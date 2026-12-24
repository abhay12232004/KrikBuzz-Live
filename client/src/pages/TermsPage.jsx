import { Card } from '../components/ui/Card.jsx';
import { CONTACT_EMAIL } from '../utils/constants.js';

export function TermsPage() {
  return (
    <div className="max-w-3xl mx-auto flex flex-col gap-4">
      <h1 className="font-display text-[28px] lg:text-[36px] font-bold text-text">
        Terms of Use
      </h1>
      <Card>
        <ul className="flex flex-col gap-3 text-sm text-text-2 leading-relaxed list-disc list-inside">
          <li>
            This is a hackathon demonstration with a simulated match and fictional teams and
            players.
          </li>
          <li>Points and badges have no money value. This is not betting.</li>
          <li>No abusive, hateful or unlawful messages; accounts may be removed.</li>
          <li>AI commentary and answers can be wrong.</li>
          <li>The service is provided as is and may be reset or stopped at any time.</li>
          <li>
            Contact: <span className="text-blue-text">{CONTACT_EMAIL}</span>
          </li>
        </ul>
      </Card>
    </div>
  );
}
