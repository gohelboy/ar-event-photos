const INSTAGRAM_URL = "https://www.instagram.com/gohelboy/";
const SITE_URL = "https://dwarkesh.vercel.app";

export default function CreditFooter({ overlay = false }) {
  return (
    <footer
      className={`credit-footer${overlay ? " credit-footer-overlay" : ""}`}
    >
      <span>Made by </span>
      <a href={INSTAGRAM_URL} target="_blank" rel="noreferrer noopener">
        @gohelboy
      </a>
      <span> · </span>
      <a href={SITE_URL} target="_blank" rel="noreferrer noopener">
        dwarkesh.vercel.app
      </a>
    </footer>
  );
}
