import TrainingWorkspace from "@/components/training/TrainingWorkspace";
import { PageHeader } from "@/components/ui/PageHeader";

export default function TrainingPage() {
  return <div className="student-feature"><PageHeader eyebrow="Your career" title="Training & workshops" subtitle="Build practical skills and explore learning opportunities." /><TrainingWorkspace /></div>;
}
