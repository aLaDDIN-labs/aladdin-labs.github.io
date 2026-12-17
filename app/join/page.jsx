import { L } from "../../components/L";
import { getContact } from "../../lib/data";

export const metadata = { title: "Join", description: "Join the ALADDIN Lab at KRICT: students and postdoctoral researchers interested in structural biology-based drug discovery (구조생물학 기반 신약개발)." };

export default function Join() {
  const c = getContact();
  // Same source as the footer and Contact page (data/contact.yaml). `join_email` overrides the first address.
  const email = c.join_email || (c.emails ?? [])[0] || "";
  return (
    <>
      <header className="page-head">
        <div className="container">
          <p className="eyebrow"><L en="Join" ko="합류" /></p>
          <h1 className="h1"><L en="Join the lab" ko="연구실 합류" /></h1>
        </div>
      </header>
      <div className="container prose">
        <p className="body-lg">
          <L
            en="We welcome applications from students and postdoctoral researchers interested in structural biology-based drug discovery."
            ko="구조생물학 기반 신약개발에 관심 있는 분들의 지원을 환영합니다."
          />
        </p>
        <p>
          <L en="Please send a CV and a short statement of interest to " ko="이력서와 관심 연구 분야에 대한 간단한 소개를 다음 주소로 보내 주세요: " />
          {email && <a href={`mailto:${email}`}>{email}</a>}
        </p>
      </div>
    </>
  );
}
