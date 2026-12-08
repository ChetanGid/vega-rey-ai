import React, { useState } from 'react';
import { Modal, Pressable, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { modelLabel } from '@/config/models';
import { useTheme } from '@/theme/useTheme';
import { Text } from '@/ui/Text';
import { CloseIcon } from '@/ui/icons';
import type { Message } from '../types';

type Props = {
  /** The reply being inspected. Null closes the sheet. */
  message: Message | null;
  onClose: () => void;
};

const wordCount = (text: string) => text.trim().split(/\s+/).filter(Boolean).length;

const seconds = (ms: number) => `${(ms / 1000).toFixed(1)}s`;

/**
 * Everything that went out to produce one reply.
 *
 * Reads from what was written down at send time, never from the app as it
 * stands now: the thread has grown since, the model may have changed, the
 * project's instructions may have been edited. A figure worked out afterwards
 * would be a guess wearing the clothes of a fact.
 *
 * It lists the awkward parts too. An inspector that only showed the flattering
 * ones would be worse than no inspector, because it would be believed.
 */
export function SentContextSheet({ message, onClose }: Props) {
  const { colors, radius, space } = useTheme();
  const insets = useSafeAreaInsets();
  const [showInstructions, setShowInstructions] = useState(false);

  const context = message?.context ?? null;

  return (
    <Modal
      visible={message !== null}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={onClose}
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
            WHAT WAS SENT FOR THIS ANSWER
          </Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Close"
            onPress={onClose}
            hitSlop={8}
            style={({ pressed }) => ({ opacity: pressed ? 0.5 : 1 })}
          >
            <CloseIcon size={19} color={colors.textMuted} />
          </Pressable>
        </View>

        <ScrollView
          contentContainerStyle={{
            paddingHorizontal: space.lg,
            paddingBottom: Math.max(insets.bottom, space.lg) + space.lg,
          }}
        >
          {context === null ? (
            <Text variant="body" tone="muted">
              This reply was written before the app started recording what it sent, so there is
              nothing to show. Guessing now would be worse than saying so.
            </Text>
          ) : (
            <View
              style={{
                borderWidth: 1,
                borderColor: colors.border,
                borderRadius: radius.lg,
                backgroundColor: colors.surface,
                overflow: 'hidden',
              }}
            >
              <Row
                first
                label="Project instructions"
                value={
                  context.instructions
                    ? `From “${context.projectName ?? 'a project'}” · ${wordCount(context.instructions)} words`
                    : 'None — this chat is not in a project'
                }
                action={context.instructions ? (showInstructions ? 'Hide' : 'See') : undefined}
                onAction={() => setShowInstructions((open) => !open)}
              />

              {showInstructions && context.instructions ? (
                <View
                  style={{
                    paddingHorizontal: space.lg,
                    paddingBottom: space.lg,
                    backgroundColor: colors.surfaceAlt,
                  }}
                >
                  <Text variant="reading" style={{ fontSize: 16, lineHeight: 25 }}>
                    {context.instructions}
                  </Text>
                </View>
              ) : null}

              <Row
                label={
                  context.messageCount === 1
                    ? 'This message alone'
                    : `The last ${context.messageCount} messages`
                }
                value={
                  context.omittedCount > 0
                    ? `${context.omittedCount} earlier ${
                        context.omittedCount === 1 ? 'one was' : 'ones were'
                      } left out to fit`
                    : 'The whole chat so far, nothing left out'
                }
              />

              <Row
                label="Attachments: names only"
                value={
                  context.attachmentNames.length === 0
                    ? 'None'
                    : context.attachmentNames.join(' · ')
                }
              />

              <Row
                label="Model"
                value={[
                  message?.model ? modelLabel(message.model) : 'Not recorded',
                  context.elapsedMs === null
                    ? 'did not finish'
                    : `answered in ${seconds(context.elapsedMs)}`,
                ].join(' · ')}
              />
            </View>
          )}

          <Text variant="caption" tone="faint" style={{ marginTop: space.lg, lineHeight: 18 }}>
            Nothing else left the device. Your other chats, the contents of those files, and
            anything in Settings were not included.
          </Text>
        </ScrollView>
      </View>
    </Modal>
  );
}

function Row({
  label,
  value,
  action,
  onAction,
  first = false,
}: {
  label: string;
  value: string;
  action?: string;
  onAction?: () => void;
  first?: boolean;
}) {
  const { colors, space } = useTheme();

  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'flex-start',
        gap: space.md,
        paddingHorizontal: space.lg,
        paddingVertical: space.lg,
        borderTopWidth: first ? 0 : 1,
        borderTopColor: colors.border,
      }}
    >
      <View style={{ flex: 1 }}>
        <Text variant="label">{label}</Text>
        <Text variant="caption" tone="muted" style={{ marginTop: 2 }}>
          {value}
        </Text>
      </View>
      {action && onAction ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${action} the project instructions`}
          onPress={onAction}
          hitSlop={8}
          style={({ pressed }) => ({ opacity: pressed ? 0.5 : 1 })}
        >
          <Text variant="label" tone="accent">
            {action}
          </Text>
        </Pressable>
      ) : null}
    </View>
  );
}
