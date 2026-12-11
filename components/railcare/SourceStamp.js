import { formatLastVerified } from '@/lib/railcare/format';

export default function SourceStamp({ facility, compact = false }) {
  return (
    <div className={`rc-source${compact ? ' rc-source-compact' : ''}`}>
      <span className="rc-source-name">Source: {facility.source.name}</span>
      {facility.source.isSample ? <span className="rc-source-tag">Sample source</span> : null}
      <span className="rc-source-verified">
        {facility.verification.isVerified
          ? formatLastVerified(facility.verification.lastVerifiedAt)
          : 'Not verified'}
      </span>
    </div>
  );
}
