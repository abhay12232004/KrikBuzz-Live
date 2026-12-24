import { Card } from '../ui/Card.jsx';
import { Tag } from '../ui/Tag.jsx';

export function InningsSummary({ summary }) {
  if (!summary) return null;
  const isAi = summary.source === 'ai';

  return (
    <Card
      title={`Innings ${summary.innings} summary`}
      action={<Tag variant={isAi ? 'ai' : 'auto'}>{isAi ? 'AI' : 'Auto'}</Tag>}
    >
      <ol className="list-decimal list-inside flex flex-col gap-2 text-sm text-text-2">
        {(summary.highlights || []).map((line, idx) => (
          <li key={idx} className="text-text">
            {line}
          </li>
        ))}
      </ol>
    </Card>
  );
}
