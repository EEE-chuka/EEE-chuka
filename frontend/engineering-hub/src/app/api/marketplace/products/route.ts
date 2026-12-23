


import { NextRequest } from "next/server";
import { proxyMarketplaceRequest } from "@/lib/api/marketplace-proxy";

export async function GET(request: NextRequest) {
  const queryString = request.nextUrl.searchParams.toString();

  const backendPath = queryString
    ? `/marketplace/products?${queryString}`
    : "/marketplace/products";

  return proxyMarketplaceRequest({
    method: "GET",
    backendPath,
    request,
    authenticated: false,
  });
}

export async function POST(request: NextRequest) {
  return proxyMarketplaceRequest({
    method: "POST",
    backendPath: "/marketplace/products",
    request,
    authenticated: true,
  });
}
