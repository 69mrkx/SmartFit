// Collegamento al server di posta (SDD 2.3, componente "Servizio SMTP"): Notifiche
// gli passa solo destinatario, oggetto e testo. In esercizio è Nodemailer verso il
// server SMTP configurato in .env; nei test di unità lo sostituisce un mock.
import nodemailer from "nodemailer";

export interface MessaggioPosta {
  destinatario: string;
  oggetto: string;
  corpo: string;
}

export interface ServizioPosta {
  /** @throws se il server di posta non accetta il messaggio. */
  invia(messaggio: MessaggioPosta): Promise<void>;
}

/** Tempo massimo di ogni fase della connessione: un server muto non blocca la richiesta. */
const TIMEOUT_SMTP_MS = 5000;

export class PostaSmtp implements ServizioPosta {
  private trasporto: ReturnType<typeof nodemailer.createTransport> | undefined;

  constructor(
    private readonly host: string,
    private readonly porta: number,
    private readonly mittente: string,
  ) {}

  /** Legge SMTP_HOST, SMTP_PORT e SMTP_MITTENTE (vedi .env.example). */
  static daAmbiente(): PostaSmtp {
    return new PostaSmtp(
      process.env.SMTP_HOST ?? "localhost",
      Number(process.env.SMTP_PORT ?? 1025),
      process.env.SMTP_MITTENTE ?? "SmartFit <noreply@smartfit.local>",
    );
  }

  async invia({ destinatario, oggetto, corpo }: MessaggioPosta): Promise<void> {
    this.trasporto ??= nodemailer.createTransport({
      host: this.host,
      port: this.porta,
      // In locale il server di prova non ha TLS; in esercizio la porta 465 lo usa sempre.
      secure: this.porta === 465,
      connectionTimeout: TIMEOUT_SMTP_MS,
      greetingTimeout: TIMEOUT_SMTP_MS,
      socketTimeout: TIMEOUT_SMTP_MS,
    });
    await this.trasporto.sendMail({ from: this.mittente, to: destinatario, subject: oggetto, text: corpo });
  }
}
