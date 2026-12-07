import React from 'react';
import { Image, Pressable, ScrollView, View } from 'react-native';

import { attachmentUri } from '@/lib/attachmentFiles';
import { formatBytes } from '@/lib/formatBytes';
import { Text } from '@/ui/Text';
import { CloseIcon, FileIcon } from '@/ui/icons';
import { useTheme } from '@/theme/useTheme';
import type { Attachment } from '../types';

type Props = {
  attachments: Attachment[];
  onRemove: (id: string) => void;
};

const THUMB = 60;
const BADGE = 20;

/** Staged attachments, above the input, each removable before sending. */
export function AttachmentPreviewRow({ attachments, onRemove }: Props) {
  const { colors, radius, space } = useTheme();

  if (attachments.length === 0) return null;

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={{
        gap: space.sm,
        paddingBottom: space.sm,
        paddingHorizontal: space.xs,
      }}
    >
      {attachments.map((attachment) => {
        const size = formatBytes(attachment.size);
        const isImage = attachment.kind === 'image';

        return (
          <View
            key={attachment.id}
            // Room at the top-right for the remove badge to overhang.
            style={{ paddingTop: BADGE / 2, paddingRight: BADGE / 2 }}
          >
            {isImage ? (
              <Image
                source={{ uri: attachmentUri(attachment) }}
                accessibilityLabel={attachment.name}
                style={{
                  width: THUMB,
                  height: THUMB,
                  borderRadius: radius.md,
                  backgroundColor: colors.surfaceAlt,
                }}
              />
            ) : (
              <View
                style={{
                  height: THUMB,
                  maxWidth: 210,
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: space.sm,
                  paddingHorizontal: space.sm,
                  borderRadius: radius.md,
                  backgroundColor: colors.surface,
                  borderWidth: 1,
                  borderColor: colors.border,
                }}
              >
                <View
                  style={{
                    width: 34,
                    height: 34,
                    borderRadius: radius.sm,
                    alignItems: 'center',
                    justifyContent: 'center',
                    backgroundColor: colors.accentSoft,
                  }}
                >
                  <FileIcon size={18} color={colors.accent} />
                </View>
                <View style={{ flexShrink: 1, paddingRight: space.xs }}>
                  <Text variant="label" numberOfLines={1}>
                    {attachment.name}
                  </Text>
                  {size ? (
                    <Text variant="caption" tone="faint">
                      {size}
                    </Text>
                  ) : null}
                </View>
              </View>
            )}

            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Remove ${attachment.name}`}
              onPress={() => onRemove(attachment.id)}
              hitSlop={10}
              style={({ pressed }) => ({
                position: 'absolute',
                top: 0,
                right: 0,
                width: BADGE,
                height: BADGE,
                borderRadius: radius.pill,
                alignItems: 'center',
                justifyContent: 'center',
                // Dark scrim on a photo, so it reads whatever the photo is.
                backgroundColor: isImage ? colors.badge : colors.surfaceAlt,
                borderWidth: isImage ? 0 : 1,
                borderColor: colors.border,
                opacity: pressed ? 0.7 : 1,
              })}
            >
              <CloseIcon size={12} color={isImage ? colors.badgeFg : colors.textMuted} />
            </Pressable>
          </View>
        );
      })}
    </ScrollView>
  );
}
