// Utility to generate unique, human-readable ticket IDs
// - Citizen Ticket ID: CIT-YYYYMMDD-XXXX
// - Issue Ticket ID: ISS-<CAT>-YYYYMMDD-XXXX
// Where XXXX is a short base36 segment for uniqueness

function pad(n: number): string {
  return n.toString().padStart(2, '0');
}

function dateStamp(d = new Date()): string {
  const y = d.getFullYear();
  const m = pad(d.getMonth() + 1);
  const day = pad(d.getDate());
  return `${y}${m}${day}`;
}

function shortRand(len = 4): string {
  return Math.random().toString(36).slice(2, 2 + len).toUpperCase();
}

export function generateCitizenTicketId(d = new Date()): string {
  return `CIT-${dateStamp(d)}-${shortRand(5)}`;
}

export function generateIssueTicketId(category?: string, d = new Date()): string {
  const cat = (category || 'GEN').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 4) || 'GEN';
  return `ISS-${cat}-${dateStamp(d)}-${shortRand(5)}`;
}

export type TicketIds = {
  citizenTicketId: string;
  issueTicketId: string;
};

export function generateTicketIds(category?: string, d = new Date()): TicketIds {
  return {
    citizenTicketId: generateCitizenTicketId(d),
    issueTicketId: generateIssueTicketId(category, d),
  };
}
