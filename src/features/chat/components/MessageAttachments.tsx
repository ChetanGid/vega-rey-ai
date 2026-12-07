import React from 'react';
import { Image, View } from 'react-native';

import { attachmentUri } from '@/lib/attachmentFiles';
import { formatBytes } from '@/lib/formatBytes';
import { Text } from '@/ui/Text';
import { FileIcon } from '@/ui/icons';
import { useTheme } from '@/theme/useTheme';
import type { Attachment } from '../types';

const IMAGE_WIDTH = 196;

/** Attachments as they appear inside a sent bubble. */
export function MessageAttachments({ attachments }: { attachments: Attachment[] }) {
  const { colors, radius, space } = useTheme();

  if (attachments.length === 0) return null;

  return (
    <View style={{ gap: space.sm }}>
      {attachments.map((attachment) => {
        if (attachment.kind === 'image') {
          // Keep the photo's own proportions, within limits, so a panorama and
          // a portrait shot both stay readable in the thread.
          const ratio =
            attachment.width && attachment.height ? attachment.width / attachment.height : 1;
          const height = Math.round(Math.min(Math.max(IMAGE_WIDTH / ratio, 110), 260));

          return (
            <Image
              key={attachment.id}
              source={{ uri: attachmentUri(attachment) }}
              accessibilityLabel={attachment.name}
              resizeMode="cover"
              style={{
                width: IMAGE_WIDTH,
                height,
                borderRadius: radius.md,
                backgroundColor: colors.surfaceAlt,
              }}
            />
          );
        }

        const size = formatBytes(attachment.size);

        return (
          <View
            key={attachment.id}
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: space.sm,
              paddingVertical: space.sm,
              paddingHorizontal: space.md,
              borderRadius: radius.md,
              backgroundColor: colors.bg,
            }}
          >
            <FileIcon size={18} color={colors.textMuted} />
            <View style={{ flexShrink: 1 }}>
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
        );
      })}
    </View>
  );
}
