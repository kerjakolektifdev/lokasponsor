export type SupportMessage = {
  id: string;
  sender_type: 'customer' | 'admin' | 'system';
  body: string;
  created_at: string;
};

export function mergeSupportMessages(
  current: readonly SupportMessage[],
  incoming: readonly SupportMessage[],
): SupportMessage[] {
  const messagesById = new Map(current.map((message) => [message.id, message]));

  for (const message of incoming) {
    messagesById.set(message.id, message);
  }

  return [...messagesById.values()].sort(
    (left, right) =>
      left.created_at.localeCompare(right.created_at) || left.id.localeCompare(right.id),
  );
}
