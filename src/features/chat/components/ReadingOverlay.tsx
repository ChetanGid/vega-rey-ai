import React, { useState } from 'react';
import { Modal, Pressable, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { READING_SCALE, useSettingsStore } from '@/store/settingsStore';
import { useTheme } from '@/theme/useTheme';
import { Text } from '@/ui/Text';
import { CloseIcon } from '@/ui/icons';
import { MarkdownBody } from './MarkdownBody';

type Props = {
  /** The reply to read. Null closes the overlay. */
  text: string | null;
  onClose: () => void;
};

/**
 * One reply, full screen, with nothing else on it.
 *
 * A Modal rather than a route: the text would otherwise have to travel through
 * URL params, and a reply is far too long for that. Nothing here needs to be
 * linkable or survive a back gesture beyond closing.
 */
export function ReadingOverlay({ text, onClose }: Props) {
  const { colors, radius, space } = useTheme();
  const insets = useSafeAreaInsets();

  const scale = useSettingsStore((state) => state.readingScale);
  const face = useSettingsStore((state) => state.readingFace);
  const nudge = useSettingsStore((state) => state.nudgeReadingScale);
  const setFace = useSettingsStore((state) => state.setReadingFace);

  const [controlsOpen, setControlsOpen] = useState(false);

  return (
    <Modal
      visible={text !== null}
      animationType="fade"
      onRequestClose={onClose}
      statusBarTranslucent
    >
      <View style={{ flex: 1, backgroundColor: colors.bg, paddingTop: insets.top }}>
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: space.sm,
            paddingHorizontal: space.lg,
            paddingVertical: space.md,
          }}
        >
          <Text variant="eyebrow" tone="faint" style={{ flex: 1 }}>
            READING
          </Text>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Text options"
            accessibilityState={{ expanded: controlsOpen }}
            onPress={() => setControlsOpen((open) => !open)}
            hitSlop={8}
            style={({ pressed }) => ({
              paddingHorizontal: space.sm,
              paddingVertical: 2,
              borderRadius: radius.sm,
              backgroundColor: controlsOpen || pressed ? colors.surfaceAlt : 'transparent',
            })}
          >
            {/* Aa, the conventional mark for this, at two sizes in one word. */}
            <Text variant="label" style={{ fontSize: 17 }}>
              A
              <Text variant="label" style={{ fontSize: 12 }}>
                a
              </Text>
            </Text>
          </Pressable>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Close reading mode"
            onPress={onClose}
            hitSlop={8}
            style={({ pressed }) => ({ opacity: pressed ? 0.5 : 1 })}
          >
            <CloseIcon size={19} color={colors.textMuted} />
          </Pressable>
        </View>

        {controlsOpen ? (
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: space.sm,
              marginHorizontal: space.lg,
              marginBottom: space.md,
              padding: space.sm,
              borderRadius: radius.md,
              borderWidth: 1,
              borderColor: colors.border,
              backgroundColor: colors.surface,
            }}
          >
            <Step
              label="Smaller text"
              glyph="A"
              glyphSize={14}
              disabled={scale <= READING_SCALE.min}
              onPress={() => nudge(-1)}
            />
            <Step
              label="Larger text"
              glyph="A"
              glyphSize={20}
              disabled={scale >= READING_SCALE.max}
              onPress={() => nudge(1)}
            />
            <View style={{ flex: 1 }} />
            <Toggle
              label="Serif"
              selected={face === 'serif'}
              onPress={() => setFace('serif')}
            />
            <Toggle label="Sans" selected={face === 'sans'} onPress={() => setFace('sans')} />
          </View>
        ) : null}

        <ScrollView
          contentContainerStyle={{
            paddingHorizontal: space.xl,
            paddingBottom: Math.max(insets.bottom, space.xl) + space.xl,
          }}
        >
          {text ? (
            <MarkdownBody scale={scale} face={face}>
              {text}
            </MarkdownBody>
          ) : null}
        </ScrollView>
      </View>
    </Modal>
  );
}

function Step({
  label,
  glyph,
  glyphSize,
  disabled,
  onPress,
}: {
  label: string;
  glyph: string;
  glyphSize: number;
  disabled: boolean;
  onPress: () => void;
}) {
  const { colors, radius, space } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => ({
        width: 40,
        height: 32,
        alignItems: 'center',
        justifyContent: 'center',
        borderRadius: radius.sm,
        marginRight: space.xs,
        backgroundColor: pressed ? colors.surfaceAlt : 'transparent',
        opacity: disabled ? 0.3 : 1,
      })}
    >
      <Text variant="label" style={{ fontSize: glyphSize }}>
        {glyph}
      </Text>
    </Pressable>
  );
}

function Toggle({
  label,
  selected,
  onPress,
}: {
  label: string;
  selected: boolean;
  onPress: () => void;
}) {
  const { colors, radius, space } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      accessibilityLabel={label}
      onPress={onPress}
      style={({ pressed }) => ({
        paddingHorizontal: space.md,
        paddingVertical: space.xs + 2,
        borderRadius: radius.sm,
        backgroundColor: selected
          ? colors.accentSoft
          : pressed
            ? colors.surfaceAlt
            : 'transparent',
      })}
    >
      <Text variant="label" tone={selected ? 'accent' : 'muted'} style={{ fontSize: 13 }}>
        {label}
      </Text>
    </Pressable>
  );
}
