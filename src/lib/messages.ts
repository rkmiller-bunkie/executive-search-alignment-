// Ready-to-paste messages that facilitators send from their own email.
// Candidate messages never mention the board's assessment.

import { formatDate } from "@/lib/labels";

type Ctx = {
  kind: "board" | "candidate";
  name: string;
  district: string;
  position: string;
  link: string;
  expiresAt: string;
  facilitator: string;
};

export function invitationMessage(c: Ctx): { subject: string; body: string } {
  const expires = formatDate(c.expiresAt);
  if (c.kind === "board") {
    return {
      subject: `Leadership priorities assessment: ${c.district} ${c.position} search`,
      body: `Hello ${c.name},

As part of ${c.district}'s search for its next ${c.position}, the Shasta County Office of Education is asking each trustee to complete a short leadership priorities assessment. It takes about 15 to 20 minutes.

Please complete it on your own, without discussing your answers with other trustees beforehand. Your individual answers are seen only by the county facilitator, who will review the combined results with the full board at a properly noticed meeting.

Your private link (please don't forward it):
${c.link}

The link works once and expires on ${expires}.

Thank you,
${c.facilitator}
Shasta County Office of Education`,
    };
  }
  return {
    subject: `Leadership profile assessment: ${c.district} ${c.position} position`,
    body: `Hello ${c.name},

Thank you for your interest in the ${c.position} position with ${c.district}. As part of the process, we ask candidates to complete a short leadership profile assessment. It takes about 15 to 20 minutes.

There are no right answers. Please answer for how you actually lead. Your responses are confidential and help shape a more useful interview conversation.

Your private link (please don't forward it):
${c.link}

The link works once and expires on ${expires}.

Thank you,
${c.facilitator}
Shasta County Office of Education`,
  };
}

export function reminderMessage(c: Ctx): { subject: string; body: string } {
  const expires = formatDate(c.expiresAt);
  const what = c.kind === "board" ? "leadership priorities assessment" : "leadership profile assessment";
  return {
    subject: `Reminder: ${what} for ${c.district}`,
    body: `Hello ${c.name},

A friendly reminder to complete the ${what} for ${c.district}'s ${c.position} ${c.kind === "board" ? "search" : "position"}. It takes about 15 to 20 minutes.

Here is a fresh private link. It replaces the one sent earlier, which no longer works:
${c.link}

This link expires on ${expires}.

Thank you,
${c.facilitator}
Shasta County Office of Education`,
  };
}
