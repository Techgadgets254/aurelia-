import React from 'react';

interface WordMaskProps {
  text: string;
  accent?: string;
  as?: 'h1' | 'h2' | 'h3';
  className?: string;
  dataReveal?: string;
}

export const WordMask: React.FC<WordMaskProps> = ({
  text,
  accent,
  as: Tag = 'h2',
  className = '',
  dataReveal = 'words',
}) => {
  const renderWords = (str: string, isBold = false) =>
    str.split(/(\s+)/).map((part, idx) => {
      if (/^\s+$/.test(part)) return part;
      return (
        <span key={`${isBold ? 'b' : 'r'}-${idx}`} className="rv-w">
          <span className={`rv-i ${isBold ? 'font-medium' : ''}`}>{part}</span>
        </span>
      );
    });

  return (
    <Tag className={className} data-reveal={dataReveal}>
      {renderWords(text, false)}
      {accent ? (
        <>
          {' '}
          {renderWords(accent, true)}
        </>
      ) : null}
    </Tag>
  );
};
