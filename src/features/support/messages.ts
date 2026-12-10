export type SupportMessage = {
  id: string;
  sender_type: 'customer' | 'admin' | 'system';
  body: string;
  created_at: string;
};

export const SUPPORT_ACKNOWLEDGEMENT =
  'Terima kasih telah menghubungi tim LokaSponsor. Keluhan Anda telah kami terima. Tim kami sedang meninjau pesan Anda dan akan berupaya merespons dalam 2–5 menit melalui chat ini.';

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
