import re
from typing import Dict, Any

class EmotionalToneGuard:
    """
    Emotional Tone Guard (Section 4.4): Protects freelance professional relationships
    from stress-induced communication degradation by analyzing drafts and generating
    boundary-preserving, constructive rewrites.
    """
    def __init__(self):
        self.tense_phrases = [
            "as per my last email", "i already told you", "i don't understand why",
            "not my problem", "you need to stop", "obviously", "you guys never",
            "unacceptable", "waste of my time", "do your job", "ridiculous"
        ]

    def analyze_tone(self, draft_message: str, client_name: str = "Client") -> Dict[str, Any]:
        text = draft_message.strip()
        lower = text.lower()
        
        detected_flags = []
        for phrase in self.tense_phrases:
            if phrase in lower:
                detected_flags.append(f"Contains potentially confrontational phrasing: '{phrase}'")

        exclamation_count = text.count("!")
        if exclamation_count >= 3:
            detected_flags.append("Multiple exclamation marks may convey exasperation or pressure.")

        word_count = len(text.split())
        all_caps_words = [w for w in text.split() if w.isupper() and len(w) > 2]
        if all_caps_words:
            detected_flags.append(f"Capitalized words ({', '.join(all_caps_words[:3])}) may appear aggressive.")

        # Risk score calculation
        risk_score = 0.1
        if detected_flags:
            risk_score += min(len(detected_flags) * 0.28, 0.75)
        if any(w in lower for w in ["cannot", "won't", "refuse", "impossible", "annoying"]):
            risk_score += 0.15

        risk_score = min(round(risk_score, 2), 0.95)

        if risk_score >= 0.60:
            tone_label = "High Friction / Defensive"
            escalation_risk = "Elevated"
        elif risk_score >= 0.35:
            tone_label = "Slightly Tense / Terse"
            escalation_risk = "Moderate"
        else:
            tone_label = "Professional & Clear"
            escalation_risk = "Low"

        # Generate constructive rewrite
        rewritten = self._generate_constructive_rewrite(text, client_name, lower)

        return {
            "original_text": text,
            "tone_label": tone_label,
            "friction_risk_score": risk_score,
            "escalation_risk": escalation_risk,
            "detected_signals": detected_flags if detected_flags else ["Tone is measured and professional."],
            "suggested_rewrite": rewritten,
            "boundary_coaching": (
                "Tip: State the timeline or fee boundary factually without expressing emotional frustration. "
                "Framing constraints around quality and agreed milestones preserves leverage."
            )
        }

    def _generate_constructive_rewrite(self, text: str, client_name: str, lower: str) -> str:
        # Check intent: deadline pushback, scope dispute, or payment follow-up
        if any(w in lower for w in ["pay", "invoice", "money", "late"]):
            return (
                f"Hi {client_name},\n\n"
                f"I hope you are having a productive week. Following up on invoice #{client_name[:3].upper()}-04, "
                f"which reached its net-15 due date earlier this week. Could you please confirm if this has been processed "
                f"by your accounts team?\n\n"
                f"Once confirmed, I will proceed with the scheduled delivery for our next milestone. Thanks for your attention to this.\n\n"
                f"Best regards,"
            )
        elif any(w in lower for w in ["scope", "extra", "change", "revision", "more"]):
            return (
                f"Hi {client_name},\n\n"
                f"Thanks for sharing the additional feedback. To ensure we maintain high technical quality and stay "
                f"aligned with our delivery timeline, these newly requested modifications fall under an expanded scope beyond "
                f"our current milestone specification.\n\n"
                f"I'm very happy to accommodate them! I can either prioritize them as part of our next sprint or provide a brief "
                f"addendum quote for the additional hours. Let me know how you'd like to proceed.\n\n"
                f"Best regards,"
            )
        else:
            return (
                f"Hi {client_name},\n\n"
                f"Thank you for the update. To ensure our deliverables remain on schedule, I am currently focused on completing "
                f"the agreed milestone deliverables. I will review your notes and provide a structured progress summary by the end of today.\n\n"
                f"Please let me know if there are any specific blockers on your side.\n\n"
                f"Best regards,"
            )

emotional_tone_guard = EmotionalToneGuard()
