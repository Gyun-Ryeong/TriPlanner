import { useEffect } from 'react'
import { PRIVACY_EFFECTIVE_DATE, PRIVACY_INTRO, PRIVACY_SECTIONS } from '../lib/privacyPolicy.js'
import './Privacy.css'

function Block({ block }) {
  if (block.type === 'text') return <p className="privacy__text">{block.text}</p>

  if (block.type === 'list') {
    return (
      <ul className="privacy__list">
        {block.items.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
    )
  }

  if (block.type === 'email') {
    return (
      <p className="privacy__text">
        {block.label}:{' '}
        <a className="privacy__link" href={`mailto:${block.address}`}>
          {block.address}
        </a>
      </p>
    )
  }

  return (
    <div className="privacy__table-wrap">
      <table className="privacy__table">
        <thead>
          <tr>
            {block.head.map((cell) => (
              <th key={cell} scope="col">{cell}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {block.rows.map((row) => (
            <tr key={row[0]}>
              {row.map((cell, index) => (
                <td key={block.head[index]}>{cell}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

// 개인정보 처리방침: 로그인하지 않아도 볼 수 있다
export default function Privacy() {
  // 화면 아래(푸터) 링크로 들어와도 맨 위부터 보이게 한다
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [])

  return (
    <div className="privacy">
      <div className="page-head">
        <div>
          <p className="page-eyebrow">PRIVACY POLICY</p>
          <h1 className="page-title">개인정보 처리방침</h1>
          <p className="page-subtitle">시행일 {PRIVACY_EFFECTIVE_DATE}</p>
        </div>
      </div>

      <div className="card">
        <p className="privacy__text">{PRIVACY_INTRO}</p>

        {PRIVACY_SECTIONS.map((section, index) => (
          <section key={section.id} className="privacy__section" aria-labelledby={`privacy-${section.id}`}>
            <h2 id={`privacy-${section.id}`} className="privacy__title">
              {index + 1}. {section.title}
            </h2>
            {section.blocks.map((block, blockIndex) => (
              <Block key={blockIndex} block={block} />
            ))}
          </section>
        ))}
      </div>
    </div>
  )
}
