import { DetailPage } from "@/components/content/detail-page"
import { ParentClaimNotice } from "@/components/parent-portal/parent-claim-notice"
export default function ParentFinancePage() { return <DetailPage notice={<ParentClaimNotice className="mb-10" />} title="Parent Finance" description="Review tuition and payment information in West African CFA francs (FCFA) through the parent portal." highlights={["Tuition overview in FCFA", "Payment history", "Outstanding balances", "Finance support contacts"]} primaryHref="/parent/dashboard" primaryLabel="Return to Parent Dashboard" /> }
