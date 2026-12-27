interface Outcome<T> {
  isErr(): boolean;
  unwrapErr(): { message: string };
  unwrap(): T;
}

/** What we need from the SDK's assembled transaction, for any result type. */
export interface Sendable<T> {
  /** What the simulation returned. */
  readonly result: Outcome<T>;
  signAndSend(): Promise<{
    readonly result: Outcome<T>;
    readonly sendTransactionResponse?: { hash: string };
    readonly getTransactionResponse?: { status: string };
  }>;
}

export interface Sent<T> {
  value: T;
  txHash: string;
}

/** The network accepted the transaction but it did not go through. */
export class TransactionFailed extends Error {
  constructor() {
    super('The network rejected this step because something changed meanwhile. Try again.');
  }
}

/** Signs, sends and waits. Throws a readable error unless the step succeeded. */
export async function send<T>(transaction: Sendable<T>): Promise<Sent<T>> {
  // A refusal the simulation already saw should not reach the signer.
  if (transaction.result.isErr()) throw new Error(transaction.result.unwrapErr().message);
  const sent = await transaction.signAndSend();
  // Checked before `result`, which the SDK cannot decode for a failed one.
  if (sent.getTransactionResponse?.status === 'FAILED') throw new TransactionFailed();
  if (sent.result.isErr()) throw new Error(sent.result.unwrapErr().message);
  const txHash = sent.sendTransactionResponse?.hash;
  if (!txHash) throw new Error('The transaction was not sent.');
  return { value: sent.result.unwrap(), txHash };
}

/**
 * Like `send`, but rebuilds and retries a rejected transaction. Needed for new
 * offers: ids are sequential, so of two offers in the same ledger one loses.
 */
export async function sendWithRetry<T>(
  build: () => Promise<Sendable<T>>,
  attempts = 4,
): Promise<Sent<T>> {
  for (let attempt = 1; ; attempt++) {
    try {
      return await send(await build());
    } catch (error) {
      if (!(error instanceof TransactionFailed) || attempt === attempts) throw error;
    }
  }
}
