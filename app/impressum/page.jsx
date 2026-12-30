import LegalPage from "@/ui/components/legal/LegalPage";
import { legalContent } from "@/lib/content/legalContent";

const content = legalContent.imprint.de;

export const metadata = {
    title: `${content.title} | DashMySite`,
    description: content.description
};

export default function ImpressumPage() {
    return <LegalPage content={content} />;
}