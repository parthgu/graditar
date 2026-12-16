import { avatarResponse } from "../../../../lib/avatar";

// The "v1" in this route's path is the library's ALGORITHM_VERSION. When that
// number goes up, add a new route beside this one and keep this one drawing
// the pictures it draws today: other sites have these URLs in their pages.
export function GET(request: Request): Response {
  return avatarResponse(new URL(request.url).searchParams);
}
