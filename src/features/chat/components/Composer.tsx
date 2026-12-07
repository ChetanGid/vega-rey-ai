import React, { useCallback, useState } from 'react';
import { Platform, Pressable, TextInput, View, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { type AnimatedStyle } from 'react-native-reanimated';

import { modelLabel } from '@/config/models';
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
export function Composer({ onSend, onStop, isStreaming, paddingStyle }: Props) {
  const { colors, radius, space, layout, type } = useTheme();
  const { inputRef, text, setText, height, reset, onContentSizeChange } = useComposer();
  const { attachments, error, pickImages, takePhoto, pickFiles, remove, clear } = useAttachments();

  const model = useSettingsStore((s) => s.model);
  const setModel = useSettingsStore((s) => s.setModel);

  const [menu, setMenu] = useState<'attach' | 'model' | null>(null);

  // Destructured rather than kept as objects: `anchor` is state, but reading it
  // off an object that also carries a ref reads to the linter as touching a ref
  // during render.
  const { ref: attachRef, anchor: attachAnchor, measure: measureAttach } = useAnchor();
  const { ref: modelRef, anchor: modelAnchor, measure: measureModel } = useAnchor();

  const openAttach = useCallback(() => {
    setMenu('attach');
    measureAttach();
  }, [measureAttach]);

  const openModel = useCallback(() => {
    setMenu('model');
    measureModel();
  }, [measureModel]);

  const closeMenu = useCallback(() => setMenu(null), []);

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

      <View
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
          onChangeText={setText}
          placeholder="Ask anything"
          placeholderTextColor={colors.textMuted}
          multiline
          accessibilityLabel="Message input"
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
              accessibilityValue={{ text: modelLabel(model) }}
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
                backgroundColor:
                  pressed || menu === 'model' ? colors.surfaceAlt : 'transparent',
              })}
            >
              <Text variant="label" style={{ fontSize: 13 }}>
                {modelLabel(model)}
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

      <ModelMenu
        visible={menu === 'model'}
        anchor={modelAnchor}
        selected={model}
        onSelect={setModel}
        onClose={closeMenu}
      />
    </Animated.View>
  );
}
