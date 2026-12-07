import React from 'react';
import { Platform, Pressable } from 'react-native';

import { Popover } from '@/ui/Popover';
import { Text } from '@/ui/Text';
import { CameraIcon, FileIcon, ImageIcon } from '@/ui/icons';
import { useTheme } from '@/theme/useTheme';
import type { AnchorRect } from '@/ui/popoverPosition';

type Props = {
  visible: boolean;
  anchor: AnchorRect | null;
  onClose: () => void;
  onPickImages: () => void;
  onTakePhoto: () => void;
  onPickFiles: () => void;
};

/** What the + button opens: three ways to attach something. */
export function AttachMenu({
  visible,
  anchor,
  onClose,
  onPickImages,
  onTakePhoto,
  onPickFiles,
}: Props) {
  const { colors, space } = useTheme();

  const options = [
    { key: 'photos', label: 'Photos', icon: ImageIcon, onPress: onPickImages },
    // The camera needs real hardware, which the web preview has no claim on.
    ...(Platform.OS === 'web'
      ? []
      : [{ key: 'camera', label: 'Camera', icon: CameraIcon, onPress: onTakePhoto }]),
    { key: 'files', label: 'Files', icon: FileIcon, onPress: onPickFiles },
  ];

  // Close first, then act: the picker is itself a modal, and two stacked
  // modals do not reliably present on iOS.
  const choose = (action: () => void) => () => {
    onClose();
    action();
  };

  return (
    <Popover visible={visible} anchor={anchor} onClose={onClose} closeLabel="Close attachment menu">
      {options.map(({ key, label, icon: Icon, onPress }, index) => (
        <Pressable
          key={key}
          accessibilityRole="button"
          accessibilityLabel={label}
          onPress={choose(onPress)}
          style={({ pressed }) => ({
            flexDirection: 'row',
            alignItems: 'center',
            gap: space.md,
            paddingHorizontal: space.md,
            paddingVertical: space.md,
            backgroundColor: pressed ? colors.surfaceAlt : 'transparent',
            borderTopWidth: index === 0 ? 0 : 1,
            borderTopColor: colors.border,
          })}
        >
          <Icon size={19} color={colors.textMuted} />
          <Text variant="label">{label}</Text>
        </Pressable>
      ))}
    </Popover>
  );
}
