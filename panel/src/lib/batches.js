import { addHours, formatDistanceToNowStrict, parseISO } from 'date-fns';

/**
 * Where an offer stands in its batches. WhatsApp lets the paid template reach
 * a set number of different people a day (250 now), so a bigger offer goes out
 * over several days: the first batch, then each retry of it (the bot queues
 * the next one itself, 24 hours on). Worked out from the offers in the list.
 */
export function batchInfo(campaign, campaigns, perDay = 250) {
  const byId = new Map(campaigns.map((c) => [c.id, c]));
  // A resend of the failed ones is not a batch; only the next-batch retries are.
  const isBatch = (x) => x.retry_kind !== 'failed';
  const childOf = (c) => campaigns.find((x) => x.retry_of === c.id && isBatch(x) && x.status !== 'cancelled') || null;

  // Walk back to the first batch, then forward through all of them.
  let root = campaign;
  while (root.retry_of > 0 && isBatch(root) && byId.has(root.retry_of)) root = byId.get(root.retry_of);
  const chain = [];
  for (let c = root; c && chain.length < 100; c = childOf(c)) chain.push(c);

  const number = chain.indexOf(campaign) + 1;
  const previous = number > 1 ? chain[number - 2] : null;
  const next = chain[number] || null;

  const sentBatches = chain.filter((c) => c.status === 'sent');
  const latestSent = sentBatches[sentBatches.length - 1];
  const everyone = (root.delivery?.sent || 0) + (root.delivery?.skipped || 0);
  const sentSoFar = sentBatches.reduce((n, c) => n + (c.delivery?.sent || 0), 0);
  const stillLeft = latestSent?.delivery?.skipped || 0;
  const totalBatches = sentBatches.length + Math.ceil(stillLeft / Math.max(1, perDay));

  const sentAt = campaign.status === 'sent' && campaign.scheduled_at ? parseISO(campaign.scheduled_at) : null;
  // Only the latest batch speaks for who is left; earlier ones were carried on.
  const left = !next && campaign.status === 'sent' ? campaign.delivery?.skipped || 0 : 0;
  const freesAt = sentAt ? addHours(sentAt, 24) : null;

  return {
    number,
    root,
    // Only worth saying when the offer is, or will be, more than one batch.
    multi: totalBatches > 1 || chain.length > 1,
    totalBatches: Math.max(totalBatches, chain.length),
    everyone,
    sentSoFar,
    previous,
    previousSentAt: previous?.scheduled_at ? parseISO(previous.scheduled_at) : null,
    next,
    nextAt: next?.scheduled_at ? parseISO(next.scheduled_at) : null,
    sentAt,
    left,
    freesAt,
    limitHasRoom: freesAt ? freesAt <= new Date() : false,
  };
}

export const ago = (date) => formatDistanceToNowStrict(date, { addSuffix: true });
