import { NextRequest } from "next/server";
import { proxyMarketplaceRequest } from "@/lib/api/marketplace-proxy";

type RouteContext = {
  params: Promise<{
    id: string;
  }>;
};

async function getProductId(context: RouteContext) {
  const { id } = await context.params;

  if (!id || id.includes("/")) {
    return null;
  }

  return id;
}

// Get a public product
export async function GET(
  request: NextRequest,
  context: RouteContext,
) {
  const id = await getProductId(context);

  if (!id) {
    return Response.json(
      { success: false, message: "Invalid product ID." },
      { status: 400 },
    );
  }

  return proxyMarketplaceRequest({
    method: "GET",
    backendPath: `/marketplace/products/${encodeURIComponent(id)}`,
    request,
    authenticated: false,
  });
}

// Update an existing product
export async function PATCH(
  request: NextRequest,
  context: RouteContext,
) {
  const id = await getProductId(context);

  if (!id) {
    return Response.json(
      { success: false, message: "Invalid product ID." },
      { status: 400 },
    );
  }

  return proxyMarketplaceRequest({
    method: "PATCH",
    backendPath: `/marketplace/products/${encodeURIComponent(id)}`,
    request,
    authenticated: true,
  });
}

// Delete an existing product
export async function DELETE(
  request: NextRequest,
  context: RouteContext,
) {
  const id = await getProductId(context);

  if (!id) {
    return Response.json(
      { success: false, message: "Invalid product ID." },
      { status: 400 },
    );
  }

  return proxyMarketplaceRequest({
    method: "DELETE",
    backendPath: `/marketplace/products/${encodeURIComponent(id)}`,
    request,
    authenticated: true,
  });
}