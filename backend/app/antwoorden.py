"""Antwoordbibliotheek: de teksten die de klant te zien krijgt, per taal.

De dataset leert het model alleen welke intent bij een vraag hoort. De teksten hieronder zijn apart geschreven.
Elke procedure, datum en link is gecontroleerd op swm.sr (29 december 2026):
  storing-doorgeven, meterstanden-doorgeven, betalen, mijn-swm, klantenservice, overschrijving-doorgeven,
  opzegging-doorgeven en aansluiting-aanvragen.
Controleer de teksten opnieuw als SWM die pagina's wijzigt. Zet hier niets in dat daar niet staat.
"""
import random

TALEN = ("nl", "en")
STANDAARD_TAAL = "nl"

ANTWOORDEN = {
    "nl": {
        "meterstand": (
            "U kunt uw meterstand eenvoudig online doorgeven via de pagina Meterstanden doorgeven.\n\n"
            "Houd deze gegevens bij de hand: de meterstand, de datum waarop u de meter heeft afgelezen, uw meternummer "
            "en uw aansluitnummer.\n\n"
            "Kan ik u nog ergens anders mee helpen?"
        ),
        "rekening": (
            "Ik help u graag op weg met uw waterrekening.\n\n"
            "In Mijn SWM kunt u uw rekeningen bekijken. Op de pagina Betalen vindt u alle betaalmogelijkheden, zoals "
            "Mopé, Uni5Pay+ en internetbankieren. Nieuwe rekeningen verschijnen op de 25ste van de maand. U kunt betalen "
            "tot en met de 24ste van de maand daarna.\n\n"
            "Denkt u dat uw rekening niet klopt? Neem dan contact op met de klantenservice. Zij kunnen uw gegevens "
            "inzien, ik niet."
        ),
        "storing": (
            "Wat vervelend dat er een probleem is met uw water!\n\n"
            "Kijk eerst of uw hoofdkraan openstaat en vraag of uw buren er ook last van hebben. Is het probleem niet "
            "opgelost? Meld het dan bij SWM via de pagina Storing doorgeven. Omschrijf kort wat er aan de hand is en "
            "vermeld ook uw adres.\n\n"
            "Kan ik u nog ergens anders mee helpen?"
        ),
        "verhuizing": (
            "Gaat u verhuizen of verandert de bewoner? Dat regelt u online bij SWM.\n\n"
            "• Komt er een nieuwe bewoner of eigenaar? Geef dan een overschrijving door.\n"
            "• Komt het pand leeg te staan? Geef dan een opzegging door.\n\n"
            "Doe dit ruim van tevoren of op het moment van de verhuizing. Houd uw aansluitnummer, klantnummer en "
            "identiteitsbewijs bij de hand.\n\n"
            "Kan ik u nog ergens anders mee helpen?"
        ),
        "nieuwe_aansluiting": (
            "Bouwt u of gaat u wonen in een gebied waar SWM water levert? Dan kunt u een aansluiting op het waterleidingnet "
            "aanvragen.\n\n"
            "Op de pagina Aansluiting aanvragen vindt u het aanvraagformulier, de stappen en de documenten die u nodig "
            "heeft. U kunt de aanvraag online indienen of langsgaan bij de klantenservice.\n\n"
            "Kan ik u nog ergens anders mee helpen?"
        ),
        "begroeting": (
            "Hallo! Welkom bij de digitale waterassistent van SWM. Waarmee kan ik u helpen?\n\n"
            "U kunt mij vragen stellen over meterstanden, rekeningen, storingen, verhuizingen en nieuwe aansluitingen."
        ),
        # Deze zin is letterlijk voorgeschreven in de schoolopdracht.
        "onbekend": "Dat weet ik niet. Een medewerker helpt u verder.",
        "buiten_onderwerp": (
            "Sorry! Ik kan u alleen helpen met vragen over de diensten van SWM, zoals meterstanden, waterrekeningen, "
            "storingen, verhuizingen en nieuwe aansluitingen. Waarmee kan ik u helpen?"
        ),
        "leeg": "Ik heb geen vraag ontvangen. Typ uw vraag en probeer het opnieuw.",
        "te_lang": "Uw vraag is te lang. Probeer het korter te vragen (maximaal 500 tekens).",
    },
    "en": {
        "meterstand": (
            "You can easily submit your meter reading online on the Meterstanden doorgeven page.\n\n"
            "Please have these details ready: the meter reading, the date on which you read the meter, your meter number "
            "and your connection number (aansluitnummer).\n\n"
            "Is there anything else I can help you with?"
        ),
        "rekening": (
            "I'm happy to help you with your water bill.\n\n"
            "You can view your bills in Mijn SWM. The Betalen page lists all payment options, such as Mopé, Uni5Pay+ and "
            "online banking. New bills are issued on the 25th of the month. You can pay until the 24th of the following "
            "month.\n\n"
            "Do you think your bill is incorrect? Please contact customer service. They can look up your details, I "
            "cannot."
        ),
        "storing": (
            "I'm sorry to hear you are having a problem with your water!\n\n"
            "First check that your main valve is open, and ask your neighbours whether they have the same problem. Is it "
            "still not solved? Please report it to SWM on the Storing doorgeven page. Briefly describe what is wrong and "
            "include your address.\n\n"
            "Is there anything else I can help you with?"
        ),
        "verhuizing": (
            "Are you moving, or is the resident changing? You can arrange this online with SWM.\n\n"
            "• Is there a new resident or owner? Request a transfer (overschrijving).\n"
            "• Will the property be empty? Request a cancellation (opzegging).\n\n"
            "Please do this well in advance or at the time of your move. Have your connection number, customer number and "
            "proof of identity ready.\n\n"
            "Is there anything else I can help you with?"
        ),
        "nieuwe_aansluiting": (
            "Are you building or moving to a home in an area where SWM supplies water? Then you can apply for a connection "
            "to the water network.\n\n"
            "The Aansluiting aanvragen page has the application form, the steps and the documents you need. You can apply "
            "online or visit customer service.\n\n"
            "Is there anything else I can help you with?"
        ),
        "begroeting": (
            "Hello! Welcome to the SWM digital water assistant. How can I help you today?\n\n"
            "You can ask me about meter readings, water bills, water problems, moving house and new connections."
        ),
        "onbekend": "I don't know the answer to that. A staff member will help you further.",
        "buiten_onderwerp": (
            "Sorry! I can only help you with questions about SWM services, such as meter readings, water bills, water "
            "problems, moving house and new connections. How can I help you?"
        ),
        "leeg": "I did not receive a question. Please type your question and try again.",
        "te_lang": "Your question is too long. Please keep it under 500 characters.",
    },
}

# Korte varianten, zodat de bot niet steeds dezelfde lange tekst herhaalt. Ze passen bij "Hallo" en bij "Hoe gaat het?".
BEGROETINGEN = {
    "nl": (
        ANTWOORDEN["nl"]["begroeting"],
        "Hallo! Fijn dat u er bent. Waarmee kan ik u helpen?",
        "Hallo! Hier stroomt alles goed. Wat kan ik voor u doen?",
        "Welkom! Ik help u graag met uw vraag over water. Waar gaat het over?",
    ),
    "en": (
        ANTWOORDEN["en"]["begroeting"],
        "Hello! Good to have you here. How can I help you?",
        "Hello! Everything is flowing nicely here. What can I do for you?",
        "Welcome! I'm happy to help with your water question. What is it about?",
    ),
}


def kies_antwoord(sleutel: str, taal: str) -> str:
    """Vaste tekst per intent. Alleen een begroeting varieert."""
    return random.choice(BEGROETINGEN[taal]) if sleutel == "begroeting" else ANTWOORDEN[taal][sleutel]


_BASIS = "https://swm.sr/"
# (pagina, tekst op de knop in het Nederlands, tekst op de knop in het Engels). De pagina's van SWM zijn Nederlandstalig.
_LINKS = {
    "meterstand": [("e-diensten/meterstanden-doorgeven/", "Meterstanden doorgeven", "Submit meter reading")],
    "rekening": [("mijn-swm", "Mijn SWM", "Mijn SWM"), ("betalen/", "Betalen", "Payment options")],
    "storing": [("e-diensten/storing-doorgeven/", "Storing doorgeven", "Report a problem")],
    "verhuizing": [("e-diensten/overschrijving-doorgeven/", "Overschrijving doorgeven", "Request a transfer"),
                   ("e-diensten/opzegging-doorgeven/", "Opzegging doorgeven", "Request a cancellation")],
    "nieuwe_aansluiting": [("e-diensten/aansluiting-aanvragen/", "Aansluiting aanvragen", "Apply for a connection")],
    "begroeting": [],
    "buiten_onderwerp": [],
    "onbekend": [("contact", "Contact met SWM", "Contact SWM")],
}


def links(sleutel: str, taal: str) -> list[dict[str, str]]:
    return [{"url": _BASIS + pad, "label": nl if taal == "nl" else en} for pad, nl, en in _LINKS[sleutel]]
