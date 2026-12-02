/**
 * CV builder helpers, shared by the server (AI prompt + fallback) and the browser (works offline).
 */
export interface CvInput {
  name: string; role?: string; email?: string; phone?: string; location?: string;
  summary?: string; experience?: string; education?: string; skills?: string; extras?: string;
}

export function cvPrompt(i: CvInput): { system: string; user: string } {
  const system =
    'You are a professional CV writer. Write a clean, ATS-friendly CV in Markdown using ONLY the facts given. ' +
    'Never invent employers, dates, degrees or numbers. Improve wording: strong action verbs, concise bullet points, ' +
    'results first. Structure: "# Name", a contact line, "## Profile" (2–3 sentences tailored to the target role), ' +
    '"## Experience", "## Education", "## Skills", and "## Additional" only if extras were given. ' +
    'Leave out empty sections. Output only the CV, no commentary.';
  const lines = [
    `Name: ${i.name}`,
    i.role && `Target role: ${i.role}`,
    i.email && `Email: ${i.email}`,
    i.phone && `Phone: ${i.phone}`,
    i.location && `Location: ${i.location}`,
    i.summary && `About me: ${i.summary}`,
    i.experience && `Experience:\n${i.experience}`,
    i.education && `Education:\n${i.education}`,
    i.skills && `Skills: ${i.skills}`,
    i.extras && `Extras (certificates, languages, volunteering): ${i.extras}`,
  ].filter(Boolean);
  return { system, user: lines.join('\n\n') };
}

const bullets = (text = '') =>
  text.split(/\n+/).map((l) => l.replace(/^[\s•*\-–]+/, '').trim()).filter(Boolean)
    .map((l) => `- ${l.charAt(0).toUpperCase()}${l.slice(1)}`).join('\n');

/** A tidy CV without any AI: used when the AI is unreachable or the visitor is offline. */
export function craftCvLocally(i: CvInput): string {
  const contact = [i.email, i.phone, i.location].filter(Boolean).join(' · ');
  const skills = (i.skills || '').split(/[,;\n]+/).map((s) => s.trim()).filter(Boolean);
  const profile = i.summary?.trim() ||
    (i.role ? `${i.role} candidate${skills.length ? ` skilled in ${skills.slice(0, 4).join(', ')}` : ''}, ready to contribute from day one.` : '');
  return [
    `# ${i.name.trim()}`,
    i.role ? `**${i.role.trim()}**` : '',
    contact,
    profile && `## Profile\n${profile}`,
    i.experience?.trim() && `## Experience\n${bullets(i.experience)}`,
    i.education?.trim() && `## Education\n${bullets(i.education)}`,
    skills.length ? `## Skills\n${skills.join(' · ')}` : '',
    i.extras?.trim() && `## Additional\n${bullets(i.extras)}`,
  ].filter(Boolean).join('\n\n');
}
