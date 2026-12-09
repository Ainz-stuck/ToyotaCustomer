export function handleInquiriesServicesPost(
  request: Request,
  deps: { env: Record<string, string | undefined>; createClient: unknown },
): Promise<{ status: number; body: Record<string, unknown> }>;

export function handleInquiriesServicesPatch(
  request: Request,
  deps: { env: Record<string, string | undefined>; createClient: unknown },
): Promise<{ status: number; body: Record<string, unknown> }>;
