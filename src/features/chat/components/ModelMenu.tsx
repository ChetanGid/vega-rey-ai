import React from 'react';
import { Pressable, View } from 'react-native';

import { MODELS } from '@/config/models';
import { Popover } from '@/ui/Popover';
import { Text } from '@/ui/Text';
import { CheckIcon, ScalesIcon } from '@/ui/icons';
import { useTheme } from '@/theme/useTheme';
import type { AnchorRect } from '@/ui/popoverPosition';

type Props = {
  visible: boolean;
  anchor: AnchorRect | null;
  selected: string;
  onSelect: (id: string) => void;
  /** Null when there is no second model to compare against. */
  partnerLabel: string | null;
  comparing: boolean;
  onToggleCompare: () => void;
  onClose: () => void;
};

/** Wider than the attach menu: these rows carry a name and a line about it. */
const WIDTH = 252;

/** What the model button opens. Changing model does not touch the thread. */
export function ModelMenu({
  visible,
  anchor,
  selected,
  onSelect,
  partnerLabel,
  comparing,
  onToggleCompare,
  onClose,
}: Props) {
  const { colors, space } = useTheme();

  return (
    <Popover
      visible={visible}
      anchor={anchor}
      onClose={onClose}
      closeLabel="Close model menu"
      width={WIDTH}
    >
      {MODELS.map((model, index) => {
        const isSelected = model.id === selected;

        return (
          <Pressable
            key={model.id}
            accessibilityRole="button"
            accessibilityState={{ selected: isSelected }}
            accessibilityLabel={model.label}
            accessibilityHint={model.hint}
            onPress={() => {
              onSelect(model.id);
              onClose();
            }}
            style={({ pressed }) => ({
              flexDirection: 'row',
              alignItems: 'center',
              gap: space.sm,
              paddingHorizontal: space.md,
              paddingVertical: space.md,
              backgroundColor: pressed ? colors.surfaceAlt : 'transparent',
              borderTopWidth: index === 0 ? 0 : 1,
              borderTopColor: colors.border,
            })}
          >
            <View style={{ flex: 1 }}>
              <Text variant={isSelected ? 'bodyStrong' : 'label'}>{model.label}</Text>
              <Text variant="caption" tone="muted">
                {model.hint}
              </Text>
            </View>
            {/* The tick is the only selected state: a filled row would fight
                the pressed state on a card this small. */}
            {isSelected ? <CheckIcon size={16} color={colors.accent} /> : null}
          </Pressable>
        );
      })}

      {partnerLabel ? (
        <Pressable
          accessibilityRole="switch"
          accessibilityState={{ checked: comparing }}
          accessibilityLabel="Ask two models at once"
          accessibilityHint={`Sends each question to this model and ${partnerLabel}`}
          onPress={() => {
            onToggleCompare();
            onClose();
          }}
          style={({ pressed }) => ({
            flexDirection: 'row',
            alignItems: 'center',
            gap: space.sm,
            paddingHorizontal: space.md,
            paddingVertical: space.md,
            borderTopWidth: 1,
            borderTopColor: colors.border,
            backgroundColor: comparing
              ? colors.accentSoft
              : pressed
                ? colors.surfaceAlt
                : 'transparent',
          })}
        >
          <ScalesIcon size={16} color={comparing ? colors.accent : colors.textMuted} />
          <View style={{ flex: 1 }}>
            <Text variant="label" tone={comparing ? 'accent' : 'default'}>
              Ask two models at once
            </Text>
            <Text variant="caption" tone="muted">
              {comparing ? `On · with ${partnerLabel}` : `Compare with ${partnerLabel}`}
            </Text>
          </View>
          {comparing ? <CheckIcon size={16} color={colors.accent} /> : null}
        </Pressable>
      ) : null}
    </Popover>
  );
}
