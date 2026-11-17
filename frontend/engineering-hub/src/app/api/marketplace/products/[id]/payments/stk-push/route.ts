
import { NextRequest } from "next/server";
import { proxyMarketplaceRequest } from "@/lib/api/marketplace-proxy";

type RouteContext = {
  params: Promise<{
    id: string;
  }>;
};

export async function POST(
  request: NextRequest,
  context: RouteContext,
) {
  const { id } = await context.params;

  if (!id || id.includes("/")) {
    return Response.json(
      {
        success: false,
        message: "Invalid product ID.",
      },
      { status: 400 },
    );
  }

  return proxyMarketplaceRequest({
    method: "POST",
    backendPath: `/marketplace/products/${encodeURIComponent(id)}/payments/stk-push`,
    request,
    authenticated: true,
  });
}
