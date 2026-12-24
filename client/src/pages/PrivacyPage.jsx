import { Card } from '../components/ui/Card.jsx';
import { CONTACT_EMAIL } from '../utils/constants.js';

export function PrivacyPage() {
  return (
    <div className="max-w-3xl mx-auto flex flex-col gap-4">
      <h1 className="font-display text-[28px] lg:text-[36px] font-bold text-text">
        Privacy Policy
      </h1>
      <Card>
        <ul className="flex flex-col gap-3 text-sm text-text-2 leading-relaxed">
          <li>
            <strong className="text-text">What we store:</strong> name, email, password hash,
            predictions, points, badges, chat messages.
          </li>
          <li>
            <strong className="text-text">Why:</strong> to sign you in, run the game and show the
            leaderboard.
          </li>
          <li>
            <strong className="text-text">Who processes it:</strong> MongoDB Atlas (storage),
            Render (server), Vercel (website), Groq (chat messages and questions are sent for
            moderation and answers), Redis provider when enabled.
          </li>
          <li>
            <strong className="text-text">What others see:</strong> your name, chat messages and
            points.
          </li>
          <li>
            <strong className="text-text">Browser storage:</strong> your sign-in token is kept in
            local storage until you log out or it expires. No advertising or tracking cookies.
          </li>
          <li>
            <strong className="text-text">Deletion:</strong> email{' '}
            <span className="text-blue-text">{CONTACT_EMAIL}</span> to delete your account and data.
          </li>
          <li className="text-text-3">Last updated: 24 December 2026</li>
        </ul>
      </Card>
    </div>
  );
}
