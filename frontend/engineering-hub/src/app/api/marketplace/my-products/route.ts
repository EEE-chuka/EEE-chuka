
import { NextRequest } from "next/server";
import { proxyMarketplaceRequest } from "@/lib/api/marketplace-proxy";

export async function GET(request: NextRequest) {
  const queryString = request.nextUrl.searchParams.toString();

  const backendPath = queryString
    ? `/marketplace/my-products?${queryString}`
    : "/marketplace/my-products";

  return proxyMarketplaceRequest({
    method: "GET",
    backendPath,
    request,
    authenticated: true,
  });
}
