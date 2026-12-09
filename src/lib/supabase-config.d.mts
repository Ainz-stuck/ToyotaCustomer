export function getSupabaseConfig(
  url: string | undefined,
  key: string | undefined,
): { url: string; key: string } | null;
export function getSupabaseRestHeaders(key: string): Record<string, string>;
export function isMissingColumnError(error: { code?: string } | null | undefined): boolean;
export function createTableDebouncer(
  onFlush: (table: string) => void,
  delayMs?: number,
): { trigger: (table: string) => void; clear: () => void };
export function subscribeSupabaseTables(
  client: unknown,
  tables: readonly string[],
  onTableChange: (table: string) => void,
  channelName: string,
  delayMs?: number,
): () => void;
export function authenticateCustomer(
  request: Request,
  deps: { env: Record<string, string | undefined>; createClient: (...args: unknown[]) => unknown },
  options?: {
    unconfiguredMessage?: string;
    unauthMessage?: string;
    customerSelect?: string;
    lookupFailedMessage?: string;
    logLabel?: string;
  },
): Promise<
  | { error: { status: number; body: { error: string } } }
  | { service: unknown; user: { id: string; email?: string; email_confirmed_at?: string }; customer: Record<string, unknown>; serviceRoleKey: string }
>;
export function handleCustomerCancelPatch(
  request: Request,
  deps: { env: Record<string, string | undefined>; createClient: (...args: unknown[]) => unknown },
  options: {
    table: string;
    unconfiguredMessage: string;
    unauthMessage: string;
    notFoundMessage: string;
    cancelFailedMessage: string;
    logLabel: string;
  },
): Promise<{ status: number; body: Record<string, unknown> }>;
