import { Container, EmptyState, PageHeader } from "../../../components/shared/Section";

const make = (title: string, subtitle: string, empty: [string, string]) => () => (
  <>
    <PageHeader title={title} subtitle={subtitle} />
    <Container><EmptyState title={empty[0]} text={empty[1]} /></Container>
  </>
);

export const About = make("About the Teacher", "Biography, qualifications and teaching approach.", ["Details coming soon", "Real teacher information will be added by the administrator. Nothing is invented here."]);
export const Schedule = make("Class Schedule", "Weekly timetable (Asia/Colombo time).", ["No schedule published", "Timetables appear here once batches and times are added."]);
export const Results = make("Results & Achievements", "Verified student results and testimonials.", ["No results published", "Only verified results added by the administrator are shown."]);

const policy = (title: string) => () => (
  <>
    <PageHeader title={title} />
    <Container><EmptyState title="Draft pending" text="Policy text must be provided/reviewed by the owner before launch." /></Container>
  </>
);
export const Privacy = policy("Privacy Policy");
export const Terms = policy("Terms and Conditions");
export const Refunds = policy("Payment and Refund Policy");
