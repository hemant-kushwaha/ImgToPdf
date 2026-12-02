import Script from "next/script";
import { umamiScriptProps } from "@/lib/analytics";

export function Analytics({ websiteId }: { websiteId?: string }) {
  const props = umamiScriptProps(websiteId);
  if (!props) return null;
  return <Script strategy="afterInteractive" {...props} />;
}
