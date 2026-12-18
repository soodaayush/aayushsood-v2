import styles from "../../styles/global/footer.module.css";

export default function Footer() {
  return (
    <footer className={styles.footer}>
      <p>© 2023 - Present Aayush Sood. All Rights Reserved.</p>
      <div className={styles.links}>
        <a
          href="https://se-webring.xyz/"
          target="_blank"
          rel="noopener noreferrer"
        >
          SE Webring ↗
        </a>
        <a className={styles.contact} href="mailto:aayush.sood@uwaterloo.ca">
          Contact
        </a>
      </div>
    </footer>
  );
}
