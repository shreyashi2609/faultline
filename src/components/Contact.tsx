const contactEmail = "shreyashisrivastava328@gmail.com";

export function Contact() {
  return (
    <address className="mt-4 not-italic leading-relaxed">
      <a
        className="text-accent underline underline-offset-4"
        href={`mailto:${contactEmail}`}
      >
        {contactEmail}
      </a>
    </address>
  );
}
