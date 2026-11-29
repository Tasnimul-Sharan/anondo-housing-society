import { getNeonAuth } from "@/lib/auth/server";

function delegate(method) {
  return async (request, context) => {
    try {
      const handlers = getNeonAuth().handler();
      return await handlers[method](request, context);
    } catch (error) {
      return Response.json(
        { error: error?.message || "Authentication service unavailable." },
        { status: 503 }
      );
    }
  };
}

export const GET = delegate("GET");
export const POST = delegate("POST");
export const PUT = delegate("PUT");
export const DELETE = delegate("DELETE");
export const PATCH = delegate("PATCH");
