import React, { useCallback, useMemo, useState } from 'react';
import { Platform, Pressable, TextInput, View, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { type AnimatedStyle } from 'react-native-reanimated';

import { modelLabel } from '@/config/models';
import { partnerModel } from '@/features/chat/compare';
import { BlanksBar } from '@/features/prompts/components/BlanksBar';
import { SlashMenu } from '@/features/prompts/components/SlashMenu';
import { matchPrompts } from '@/features/prompts/slash';
import { usePromptStore, type SavedPrompt } from '@/store/promptStore';
import { useSettingsStore } from '@/store/settingsStore';
import { IconButton } from '@/ui/IconButton';
import { Text } from '@/ui/Text';
import { noFocusRing } from '@/ui/noFocusRing';
import { ChevronDownIcon, PlusIcon, SendIcon, StopIcon } from '@/ui/icons';
import { useTheme } from '@/theme/useTheme';
import { useAnchor } from '../hooks/useAnchor';
import { useAttachments } from '../hooks/useAttachments';
import { useComposer } from '../hooks/useComposer';
import type { Attachment } from '../types';
import { AttachMenu } from './AttachMenu';
import { AttachmentPreviewRow } from './AttachmentPreviewRow';
import { ModelMenu } from './ModelMenu';

type Props = {
  onSend: (text: string, attachments: Attachment[]) => void;
  onStop: () => void;
  isStreaming: boolean;
  /** Opens the saved-prompt manager from the slash menu. */
  onManagePrompts: () => void;
  /** Which thread this composer belongs to, so a draft left for it is picked up. */
  threadId: string;
  /** Animated bottom padding from useKeyboardInsets — keeps it clear of the keyboard. */
  paddingStyle: StyleProp<AnimatedStyle<ViewStyle>>;
};

/**
 * Two rows: the text on top, the controls beneath it.
 *
 * One row would make the model name compete with the input for width, and the
 * name would have to be abbreviated to fit. Here nothing is abbreviated and the
 * input keeps the full width. The cost is a permanently taller bar.
 */
export function Composer({
  onSend,
  onStop,
  isStreaming,
  onManagePrompts,
  threadId,
  paddingStyle,
}: Props) {
  const { colors, radius, space, layout, type } = useTheme();
  const {
    inputRef,
    text,
    setText,
    height,
    reset,
    onContentSizeChange,
    selection,
    onSelectionChange,
    applyPrompt,
    fillNextBlank,
    slash,
    blanks,
    upcomingBlank,
  } = useComposer(threadId);
  const { attachments, error, pickImages, takePhoto, pickFiles, remove, clear } = useAttachments();

  const model = useSettingsStore((s) => s.model);
  const setModel = useSettingsStore((s) => s.setModel);
  const comparing = useSettingsStore((s) => s.compareModels);
  const toggleCompare = useSettingsStore((s) => s.toggleCompareModels);

  const partner = useMemo(() => partnerModel(model), [model]);

  const [menu, setMenu] = useState<'attach' | 'model' | null>(null);
  /**
   * The slash menu is not in `menu`: its visibility follows the text, so it
   * reopens when someone deletes back to a bare "/". This flag is the one
   * thing that cannot be derived — that the menu was dismissed on purpose —
   * and it is cleared by the next keystroke.
   */
  const [slashDismissed, setSlashDismissed] = useState(false);

  const prompts = usePromptStore((s) => s.prompts);
  const matches = useMemo(() => matchPrompts(prompts, slash.query), [prompts, slash.query]);

  // Destructured rather than kept as objects: `anchor` is state, but reading it
  // off an object that also carries a ref reads to the linter as touching a ref
  // during render.
  const { ref: attachRef, anchor: attachAnchor, measure: measureAttach } = useAnchor();
  const { ref: modelRef, anchor: modelAnchor, measure: measureModel } = useAnchor();
  const { ref: barRef, anchor: barAnchor, measure: measureBar } = useAnchor();

  const openAttach = useCallback(() => {
    setMenu('attach');
    measureAttach();
  }, [measureAttach]);

  const openModel = useCallback(() => {
    setMenu('model');
    measureModel();
  }, [measureModel]);

  const closeMenu = useCallback(() => setMenu(null), []);

  const changeText = useCallback(
    (next: string) => {
      setText(next);
      setSlashDismissed(false);
    },
    [setText]
  );

  const slashVisible = slash.active && !isStreaming && menu === null && !slashDismissed;

  const pickPrompt = useCallback(
    (prompt: SavedPrompt) => {
      applyPrompt(prompt.body);
    },
    [applyPrompt]
  );

  // A photo on its own is a message; text is not required.
  const canSend = text.trim().length > 0 || attachments.length > 0;

  const submit = useCallback(() => {
    if (!canSend) return;
    onSend(text.trim(), attachments);
    reset();
    // Only empties the composer — the sent message owns those files now.
    clear();
  }, [attachments, canSend, clear, onSend, reset, text]);

  return (
    <Animated.View
      style={[{ paddingHorizontal: space.md, paddingTop: space.sm }, paddingStyle]}
    >
      {error ? (
        <Text
          variant="caption"
          tone="danger"
          style={{ paddingHorizontal: space.sm, paddingBottom: space.xs }}
        >
          {error}
        </Text>
      ) : null}

      <AttachmentPreviewRow attachments={attachments} onRemove={remove} />

      {blanks.length > 0 && upcomingBlank ? (
        <BlanksBar
          count={blanks.length}
          nextLabel={upcomingBlank.label}
          onFillNext={fillNextBlank}
        />
      ) : null}

      <View
        ref={barRef}
        collapsable={false}
        // Measured on layout rather than when the menu opens: the bar is always
        // mounted, and its height changes as the input grows.
        onLayout={measureBar}
        style={{
          // White against the paper-grey ground, so the border alone separates
          // the bar from the thread scrolling under it — no shadow needed.
          backgroundColor: colors.surface,
          borderRadius: radius.lg,
          borderWidth: 1,
          borderColor: colors.border,
          paddingTop: space.md,
          paddingHorizontal: space.sm,
          paddingBottom: space.sm,
        }}
      >
        <TextInput
          ref={inputRef}
          value={text}
          onChangeText={changeText}
          selection={selection}
          onSelectionChange={(event) =>
            onSelectionChange(event.nativeEvent.selection.start)
          }
          placeholder="Ask anything, or / for a saved prompt"
          placeholderTextColor={colors.textMuted}
          multiline
          accessibilityLabel="Message input"
          accessibilityHint="Type a slash to pick a saved prompt"
          onContentSizeChange={(event) =>
            onContentSizeChange(event.nativeEvent.contentSize.height)
          }
          style={[
            type.body,
            noFocusRing,
            {
              color: colors.text,
              height,
              maxHeight: layout.composerMaxHeight,
              paddingHorizontal: space.sm,
              paddingTop: Platform.OS === 'ios' ? 2 : 0,
              paddingBottom: 0,
              textAlignVertical: 'top',
            },
          ]}
        />

        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.xs }}>
          {/* collapsable={false} keeps the view measurable on Android. */}
          <View ref={attachRef} collapsable={false}>
            <IconButton
              onPress={openAttach}
              accessibilityLabel="Add attachment"
              size={36}
              shape="square"
              variant={menu === 'attach' ? 'filled' : 'plain'}
              disabled={isStreaming}
            >
              <PlusIcon size={22} color={colors.text} />
            </IconButton>
          </View>

          <View ref={modelRef} collapsable={false}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Change model"
              accessibilityValue={{
                text: comparing && partner
                  ? `Comparing ${modelLabel(model)} and ${modelLabel(partner)}`
                  : modelLabel(model),
              }}
              onPress={openModel}
              style={({ pressed }) => ({
                flexDirection: 'row',
                alignItems: 'center',
                gap: space.xs,
                height: 34,
                paddingHorizontal: space.sm + 3,
                borderRadius: radius.md,
                borderWidth: 1,
                borderColor: colors.border,
                backgroundColor: comparing
                  ? colors.accentSoft
                  : pressed || menu === 'model'
                    ? colors.surfaceAlt
                    : 'transparent',
              })}
            >
              <Text variant="label" style={{ fontSize: 13 }}>
                {/* In compare mode the button names the mode, not one model:
                    the question is going to both, so naming one would be a
                    half-truth sitting next to the Send button. */}
                {comparing ? 'Compare 2' : modelLabel(model)}
              </Text>
              <ChevronDownIcon size={15} color={colors.textMuted} />
            </Pressable>
          </View>

          <View style={{ flex: 1 }} />

          {isStreaming ? (
            <IconButton
              onPress={onStop}
              accessibilityLabel="Stop generating"
              variant="filled"
              shape="square"
              size={38}
            >
              <StopIcon size={20} color={colors.text} />
            </IconButton>
          ) : (
            <IconButton
              onPress={submit}
              accessibilityLabel="Send message"
              variant="accent"
              shape="square"
              size={38}
              disabled={!canSend}
            >
              <SendIcon size={20} color={colors.accentFg} />
            </IconButton>
          )}
        </View>
      </View>

      <AttachMenu
        visible={menu === 'attach'}
        anchor={attachAnchor}
        onClose={closeMenu}
        onPickImages={pickImages}
        onTakePhoto={takePhoto}
        onPickFiles={pickFiles}
      />

      <SlashMenu
        visible={slashVisible}
        anchor={barAnchor}
        prompts={matches}
        query={slash.query}
        onPick={pickPrompt}
        onManage={() => {
          setSlashDismissed(true);
          onManagePrompts();
        }}
        onClose={() => setSlashDismissed(true)}
      />

      <ModelMenu
        visible={menu === 'model'}
        anchor={modelAnchor}
        selected={model}
        onSelect={setModel}
        partnerLabel={partner ? modelLabel(partner) : null}
        comparing={comparing}
        onToggleCompare={toggleCompare}
        onClose={closeMenu}
      />
    </Animated.View>
  );
}
