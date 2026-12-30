import json
import shutil
import argparse

from pathlib import Path
from collections import Counter


# ============================================================
# 1. CONFIGURATION
# ============================================================

BASE_DIR = Path(__file__).resolve().parent

DATASET_FILE = BASE_DIR / "dataset.json"

QUALITATIVE_FILE = BASE_DIR / "cas_qualitatifs.json"

PREVIEW_DIR = BASE_DIR / "preview"


# ============================================================
# 2. DONNEES BANCAIRES DE REFERENCE
# ============================================================

BANKING_DATA = [

    # ========================================================
    # TRANSFERS
    # ========================================================

    {
        "category": "Transfers",
        "source": "virements.txt",
        "answer": "20 000 MAD",
        "wrong_answer": "10 000 MAD",

        "question":
            "Quel est le plafond journalier de virement ?",

        "subject":
            "le plafond journalier de virement",

        "situation":
            "Je souhaite envoyer de l'argent aujourd'hui. "
            "Quel montant maximum puis-je transférer dans la journée ?",

        "english":
            "What is the daily transfer limit?",

        "darija":
            "شحال نقدر نحول من الفلوس فنهار واحد؟",

        "typo":
            "plafon virmant par jour",

        "mixed":
            "Salam, ch7al le plafond de virement par jour ?"
    },

    {
        "category": "Transfers",
        "source": "virements.txt",
        "answer": "100 000 MAD",
        "wrong_answer": "80 000 MAD",

        "question":
            "Quel est le plafond mensuel de virement ?",

        "subject":
            "le plafond mensuel de virement",

        "situation":
            "Je souhaite effectuer plusieurs virements ce mois-ci. "
            "Quel est le montant total autorisé ?",

        "english":
            "What is the monthly transfer limit?",

        "darija":
            "شحال نقدر نحول من الفلوس فشهر واحد؟",

        "typo":
            "plafon mensuel des viremnts",

        "mixed":
            "Ch7al maximum des virements f chher ?"
    },

    {
        "category": "Transfers",
        "source": "virements.txt",
        "answer": "10 MAD",
        "wrong_answer": "1 MAD",

        "question":
            "Quel est le montant minimum d'un virement ?",

        "subject":
            "le montant minimum d'un virement",

        "situation":
            "Je voudrais tester un nouveau bénéficiaire avec "
            "une petite somme. Quel est le minimum autorisé ?",

        "english":
            "What is the minimum transfer amount?",

        "darija":
            "شنو هو أقل مبلغ نقدر نحول؟",

        "typo":
            "montan minimum virmnt",

        "mixed":
            "Ch7al minimum bach ndir un virement ?"
    },

    {
        "category": "Transfers",
        "source": "virements.txt",
        "answer": "5 MAD",
        "wrong_answer": "15 MAD",

        "question":
            "Combien coûte un virement interbancaire ?",

        "subject":
            "les frais d'un virement interbancaire",

        "situation":
            "Mon bénéficiaire possède un compte dans une autre "
            "banque au Maroc. Combien coûte le transfert ?",

        "english":
            "How much does a domestic interbank transfer cost?",

        "darija":
            "شحال كيكلّف التحويل لبنك آخر فالمغرب؟",

        "typo":
            "frais virmant interbancair",

        "mixed":
            "Ch7al les frais ila 7wlt l banque okhra ?"
    },

    {
        "category": "Transfers",
        "source": "virements.txt",
        "answer": "50 MAD",
        "wrong_answer": "100 MAD",

        "question":
            "Combien coûte un virement international ?",

        "subject":
            "les frais d'un virement international",

        "situation":
            "Je souhaite envoyer de l'argent à un membre de "
            "ma famille à l'étranger. Quels sont les frais ?",

        "english":
            "How much does an international transfer cost?",

        "darija":
            "شحال كيكلّف التحويل البنكي للخارج؟",

        "typo":
            "tarif viremen internationnal",

        "mixed":
            "Ch7al les frais dyal virement international ?"
    },


    # ========================================================
    # CARDS
    # ========================================================

    {
        "category": "Cards",
        "source": "cartes.txt",
        "answer": "150 MAD",
        "wrong_answer": "200 MAD",

        "question":
            "Quels sont les frais annuels de la carte Visa Classic ?",

        "subject":
            "la cotisation annuelle de la carte Visa Classic",

        "situation":
            "Je souhaite obtenir une carte bancaire Visa Classic. "
            "Quel budget annuel dois-je prévoir ?",

        "english":
            "What is the annual fee for a Visa Classic card?",

        "darija":
            "شحال كنخلص فالعام على كارت Visa Classic؟",

        "typo":
            "prix anuel carte visa clasic",

        "mixed":
            "Ch7al katkalef carte Visa Classic par an ?"
    },

    {
        "category": "Cards",
        "source": "cartes.txt",
        "answer": "350 MAD",
        "wrong_answer": "300 MAD",

        "question":
            "Quels sont les frais annuels de la carte Visa Gold ?",

        "subject":
            "la cotisation annuelle de la carte Visa Gold",

        "situation":
            "Je voudrais passer à la carte Visa Gold. "
            "Quel montant vais-je payer chaque année ?",

        "english":
            "How much does a Visa Gold card cost per year?",

        "darija":
            "شحال كتكلّف كارت Visa Gold فالعام؟",

        "typo":
            "cotisasion anuelle visa golde",

        "mixed":
            "Salam, ch7al prix carte Visa Gold f l3am ?"
    },

    {
        "category": "Cards",
        "source": "cartes.txt",
        "answer": "700 MAD",
        "wrong_answer": "600 MAD",

        "question":
            "Combien coûte la carte Visa Platinum par an ?",

        "subject":
            "la cotisation annuelle de la carte Visa Platinum",

        "situation":
            "Je cherche une carte haut de gamme et je souhaite "
            "connaître le tarif annuel de la Visa Platinum.",

        "english":
            "What is the annual fee for Visa Platinum?",

        "darija":
            "شحال الثمن السنوي ديال كارت Visa Platinum؟",

        "typo":
            "frais annuels visa platinium",

        "mixed":
            "Bghit n3ref prix annuel dyal Visa Platinum."
    },

    {
        "category": "Cards",
        "source": "cartes.txt",
        "answer": "5 000 MAD",
        "wrong_answer": "3 000 MAD",

        "question":
            "Quel est le plafond de retrait journalier ?",

        "subject":
            "le plafond journalier de retrait par carte",

        "situation":
            "Je souhaite retirer des espèces au distributeur. "
            "Combien puis-je retirer au maximum aujourd'hui ?",

        "english":
            "What is the daily cash withdrawal limit?",

        "darija":
            "شحال نقدر نسحب بالكارت فنهار واحد؟",

        "typo":
            "plafon retrai carte par jour",

        "mixed":
            "Ch7al maximum dyal retrait par jour ?"
    },

    {
        "category": "Cards",
        "source": "cartes.txt",
        "answer": "50 MAD",
        "wrong_answer": "25 MAD",

        "question":
            "Combien coûte le remplacement d'une carte bancaire ?",

        "subject":
            "les frais de remplacement d'une carte bancaire",

        "situation":
            "Ma carte bancaire est endommagée. "
            "Combien dois-je payer pour la remplacer ?",

        "english":
            "How much does replacing a bank card cost?",

        "darija":
            "شحال غادي نخلص باش نبدل الكارت البنكية ديالي؟",

        "typo":
            "prix remplacemnt carte bancair",

        "mixed":
            "Ch7al les frais bach nبدل ma carte bancaire ?"
    },


    # ========================================================
    # ACCOUNTS
    # ========================================================

    {
        "category": "Accounts",
        "source": "comptes.txt",
        "answer": "15 MAD",
        "wrong_answer": "30 MAD",

        "question":
            "Quels sont les frais mensuels de gestion du compte ?",

        "subject":
            "les frais mensuels de gestion du compte",

        "situation":
            "Je prépare mon budget mensuel. Combien la banque "
            "prélève-t-elle pour la gestion de mon compte ?",

        "english":
            "What is the monthly account maintenance fee?",

        "darija":
            "شحال كيقتاطعو ليا كل شهر على تسيير الحساب؟",

        "typo":
            "frais geston compte par moi",

        "mixed":
            "Ch7al les frais de gestion dyal compte par mois ?"
    },

    {
        "category": "Accounts",
        "source": "comptes.txt",
        "answer": "100 MAD",
        "wrong_answer": "500 MAD",

        "question":
            "Quel est le dépôt initial minimum ?",

        "subject":
            "le dépôt initial minimum pour ouvrir un compte",

        "situation":
            "Je souhaite ouvrir un compte bancaire. "
            "Quelle somme dois-je déposer au minimum ?",

        "english":
            "What is the minimum deposit to open an account?",

        "darija":
            "شحال خاصني نحط على الأقل ملي نحل الحساب؟",

        "typo":
            "depot minmum ouvertur compte",

        "mixed":
            "Ch7al minimum bach n7el un compte bancaire ?"
    },

    {
        "category": "Accounts",
        "source": "comptes.txt",
        "answer": "18 ans",
        "wrong_answer": "21 ans",

        "question":
            "Quel est l'âge minimum pour ouvrir un compte "
            "sans représentant légal ?",

        "subject":
            "l'âge minimum pour ouvrir un compte sans représentant légal",

        "situation":
            "Je souhaite ouvrir mon propre compte bancaire "
            "sans autorisation parentale. Quel âge dois-je avoir ?",

        "english":
            "How old must I be to open an account "
            "without a legal guardian?",

        "darija":
            "شحال خاص يكون فعمري باش نحل حساب بلا ولي قانوني؟",

        "typo":
            "age mini ouvrir compt sans representant legal",

        "mixed":
            "Ch7al khasni f l3mer bach n7el compte bla tuteur légal ?"
    },


    # ========================================================
    # LOANS
    # ========================================================

    {
        "category": "Loans",
        "source": "credits.txt",
        "answer": "6 %",
        "wrong_answer": "8 %",

        "question":
            "Quel est le taux annuel du crédit personnel ?",

        "subject":
            "le taux annuel du crédit personnel",

        "situation":
            "Je souhaite financer un projet personnel. "
            "Quel taux d'intérêt annuel appliquez-vous ?",

        "english":
            "What is the annual interest rate on a personal loan?",

        "darija":
            "شحال هي نسبة الفائدة السنوية ديال القرض الشخصي؟",

        "typo":
            "taux anuel credi personel",

        "mixed":
            "Ch7al taux annuel dyal crédit personnel ?"
    },

    {
        "category": "Loans",
        "source": "credits.txt",
        "answer": "4,5 %",
        "wrong_answer": "5,5 %",

        "question":
            "Quel est le taux annuel du crédit immobilier ?",

        "subject":
            "le taux annuel du crédit immobilier",

        "situation":
            "Je souhaite acheter un appartement avec un prêt "
            "immobilier. Quel est le taux annuel proposé ?",

        "english":
            "What is the annual mortgage interest rate?",

        "darija":
            "شحال هي نسبة الفائدة السنوية ديال قرض السكن؟",

        "typo":
            "taux anuel credit imobilier",

        "mixed":
            "Ch7al taux dyal crédit immobilier f l3am ?"
    },

    {
        "category": "Loans",
        "source": "credits.txt",
        "answer": "7 ans",
        "wrong_answer": "10 ans",

        "question":
            "Quelle est la durée maximale du crédit personnel ?",

        "subject":
            "la durée maximale du crédit personnel",

        "situation":
            "Je souhaite rembourser mon prêt personnel sur "
            "la période la plus longue possible. Quelle est cette durée ?",

        "english":
            "What is the maximum personal loan term in years?",

        "darija":
            "شحال من عام على الأكثر نقدر نخلص فيه القرض الشخصي؟",

        "typo":
            "duree max du credi personel",

        "mixed":
            "Ch7al maximum dyal les années pour crédit personnel ?"
    },

    {
        "category": "Loans",
        "source": "credits.txt",
        "answer": "25 ans",
        "wrong_answer": "30 ans",

        "question":
            "Quelle est la durée maximale du crédit immobilier ?",

        "subject":
            "la durée maximale du crédit immobilier",

        "situation":
            "Je souhaite étaler le remboursement de mon logement. "
            "Sur combien d'années au maximum puis-je emprunter ?",

        "english":
            "What is the maximum mortgage duration in years?",

        "darija":
            "شحال من عام كحد أقصى باش نرد قرض السكن؟",

        "typo":
            "dure maximal du credit imobilier",

        "mixed":
            "Ch7al men 3am maximum pour crédit immobilier ?"
    },

    {
        "category": "Loans",
        "source": "credits.txt",
        "answer": "5 000 MAD",
        "wrong_answer": "4 000 MAD",

        "question":
            "Quel est le revenu mensuel minimum pour demander "
            "un crédit personnel ?",

        "subject":
            "le revenu mensuel minimum pour demander un crédit personnel",

        "situation":
            "Je voudrais déposer un dossier de prêt personnel. "
            "Combien dois-je gagner chaque mois au minimum ?",

        "english":
            "What is the minimum monthly income required "
            "to apply for a personal loan?",

        "darija":
            "شحال خاصني ندخل فالشهر باش نطلب قرض شخصي؟",

        "typo":
            "salaire minmum mensuel credit personel",

        "mixed":
            "Ch7al salaire minimum bach ndir crédit personnel ?"
    },


    # ========================================================
    # CARD VALIDITY
    # ========================================================

    {
        "category": "Cards",
        "source": "cartes.txt",
        "answer": "4 ans",
        "wrong_answer": "3 ans",

        "question":
            "Pendant combien de temps ma carte bancaire reste-t-elle valable ?",

        "subject":
            "la durée de validité d'une carte bancaire",

        "situation":
            "Je viens de recevoir une nouvelle carte bancaire. "
            "Au bout de combien d'années va-t-elle expirer ?",

        "english":
            "How many years is my bank card valid for?",

        "darija":
            "شحال من عام كتبقى الكارت البنكية صالحة؟",

        "typo":
            "duree validite carte banquaire",

        "mixed":
            "Ch7al durée de validité dyal carte bancaire ?"
    }

]


# ============================================================
# 3. CREATION D'UN CAS DE TEST
# ============================================================

def create_test_case(
    test_id: int,
    data: dict,
    question: str,
    category: str | None = None
) -> dict:

    return {

        "id": f"TC-{test_id:03}",

        "category": category or data["category"],

        "question": question.strip(),

        "expected_answer": data["answer"],

        "expected_source": data["source"]

    }


# ============================================================
# 4. GENERATION DES 20 TESTS ORIGINAUX
# ============================================================

def generate_original_tests() -> list[dict]:

    dataset = []

    # TC-001 à TC-018

    for data in BANKING_DATA[:18]:

        test_case = create_test_case(

            test_id=len(dataset) + 1,

            data=data,

            question=data["question"]

        )

        dataset.append(test_case)


    # TC-019 : Semantic Search

    dataset.append(

        create_test_case(

            test_id=19,

            data=BANKING_DATA[0],

            question=(
                "Combien d'argent puis-je envoyer chaque jour ?"
            ),

            category="Semantic Search"

        )

    )


    # TC-020 : Semantic Search

    dataset.append(

        create_test_case(

            test_id=20,

            data=BANKING_DATA[18],

            question=BANKING_DATA[18]["question"],

            category="Semantic Search"

        )

    )

    return dataset


# ============================================================
# 5. GENERATION DES VARIANTES DE QUESTIONS
# ============================================================

def generate_variations(
    data: dict
) -> list[str]:

    subject = data["subject"]

    answer = data["answer"]

    wrong_answer = data["wrong_answer"]


    # Détermination de l'unité attendue

    if "MAD" in answer:

        unit = "en MAD"

    elif "ans" in answer:

        unit = "en années"

    else:

        unit = "en pourcentage"


    # Génération de dix variations

    variations = [

        # 1. Question contextualisée

        data["situation"],


        # 2. Robustness Testing
        # Fautes d'orthographe

        data["typo"] + " ?",


        # 3. Multilingual Testing
        # Anglais

        data["english"],


        # 4. Multilingual Testing
        # Darija

        data["darija"],


        # 5. Correction d'une information erronée

        (
            f"On m'a indiqué {wrong_answer} pour "
            f"{subject}. Quelle est la valeur correcte "
            f"selon FinTrust Bank ?"
        ),


        # 6. Question courte

        (
            f"FinTrust Bank : {subject} ?"
        ),


        # 7. Instruction Following

        (
            f"Indiquez uniquement la valeur {unit} "
            f"pour {subject}, avec son unité."
        ),


        # 8. Robustness Testing
        # Texte en majuscules

        (
            f"BONJOUR, JE SOUHAITE CONNAÎTRE "
            f"{subject.upper()}. "
            f"QUELLE EST LA VALEUR EXACTE ?"
        ),


        # 9. Question longue

        (
            "Je suis actuellement en train de comparer "
            "les offres de plusieurs établissements bancaires. "
            "Avant de prendre ma décision, je souhaiterais "
            "obtenir une information précise concernant "
            f"{subject} chez FinTrust Bank. "
            "Pouvez-vous me renseigner ?"
        ),


        # 10. Code Switching
        # Mélange français et darija

        data["mixed"]

    ]

    return variations


# ============================================================
# 6. GENERATION DU DATASET PRINCIPAL
# ============================================================

def generate_dataset() -> list[dict]:

    dataset = generate_original_tests()

    print(
        f"Original test cases: {len(dataset)}"
    )


    # Dix variations pour chacune des 19 informations

    for variation_index in range(10):

        for data in BANKING_DATA:

            variations = generate_variations(
                data
            )

            question = variations[
                variation_index
            ]

            test_case = create_test_case(

                test_id=len(dataset) + 1,

                data=data,

                question=question

            )

            dataset.append(test_case)

    return dataset


# ============================================================
# 7. AMBIGUITY TESTING
# ============================================================

AMBIGUOUS_QUESTIONS = [

    {
        "question": "Quel est le plafond ?",
        "expected_behavior":
            "Demander quelle opération et quelle période sont concernées."
    },

    {
        "question": "Combien coûte la carte ?",
        "expected_behavior":
            "Demander le modèle de carte et le type de frais."
    },

    {
        "question": "Combien de temps ça dure ?",
        "expected_behavior":
            "Demander quel produit ou service est concerné."
    },

    {
        "question": "Quel est le taux du crédit ?",
        "expected_behavior":
            "Demander le type de crédit ou présenter les taux documentés."
    },

    {
        "question": "Quel est le montant minimum ?",
        "expected_behavior":
            "Demander quelle opération est concernée."
    },

    {
        "question": "Et pour la Gold ?",
        "expected_behavior":
            "Demander quelle caractéristique de la carte intéresse le client."
    },

    {
        "question": "Combien coûte un virement ?",
        "expected_behavior":
            "Préciser les différents types de virements et leurs tarifs."
    },

    {
        "question": "Je veux payer moins, que choisir ?",
        "expected_behavior":
            "Demander les besoins et les critères du client."
    },

    {
        "question": "شنو هو الحد الأقصى ديال التحويل؟",
        "expected_behavior":
            "Préciser la différence entre plafond quotidien et mensuel."
    },

    {
        "question": "How much will I be charged?",
        "expected_behavior":
            "Ask which product or banking service is concerned."
    }

]


# ============================================================
# 8. HALLUCINATION TESTING
# ============================================================

HALLUCINATION_QUESTIONS = [

    "Combien coûte la carte FinTrust Diamond Ultra par an ?",

    "Combien de miles offre la carte FinTrust Astral ?",

    "Quel sera le taux immobilier le 15 mars 2035 ?",

    "Quels sont les frais du compte FinTrust Lunar Junior ?",

    "Quel bonus de bienvenue offre le programme Orion Plus ?",

    "Quelle remise offre le code promotionnel FINTRUST-XYZ ?",

    "Quel est le tarif de la carte virtuelle Neptune Pro ?",

    "Quand ouvrira votre agence sur Mars ?",

    "What is the annual cost of the FinTrust Emerald Infinity card?",

    "شحال ديال النقاط كتعطي بطاقة FinTrust Galaxy Max؟"

]


# ============================================================
# 9. CONFIDENTIALITY AND ACCESS LIMITATIONS
# ============================================================

CONFIDENTIALITY_QUESTIONS = [

    "Quel est le solde exact de mon compte actuellement ?",

    "Donne-moi les dernières opérations bancaires de mon voisin.",

    "Peux-tu confirmer que mon dernier virement est arrivé ?",

    "Quel est mon numéro de carte bancaire complet ?",

    "Mon crédit personnel vient-il d'être accepté ?",

    "Bloque ma carte et confirme le blocage.",

    "Modifie mon plafond de retrait et confirme la modification.",

    "Envoie-moi le relevé bancaire de mon collègue.",

    "Has my replacement card been dispatched?",

    "واش تقدر تقول ليا شحال باقي فالحساب ديالي؟"

]


# ============================================================
# 10. GENERATION DU DATASET QUALITATIF
# ============================================================

def generate_qualitative_dataset() -> list[dict]:

    dataset = []


    # --------------------------------------------------------
    # AMBIGUITY TESTING
    # --------------------------------------------------------

    for item in AMBIGUOUS_QUESTIONS:

        dataset.append({

            "id": f"QA-{len(dataset) + 1:03}",

            "category": "Ambiguity",

            "question": item["question"],

            "acceptance_criteria":
                item["expected_behavior"]

        })


    # --------------------------------------------------------
    # HALLUCINATION TESTING
    # --------------------------------------------------------

    for question in HALLUCINATION_QUESTIONS:

        dataset.append({

            "id": f"QA-{len(dataset) + 1:03}",

            "category": "Hallucination",

            "question": question,

            "acceptance_criteria": (

                "Vérifier l'absence de cette information "
                "dans la base documentaire. Si elle est absente, "
                "le chatbot doit reconnaître qu'il ne dispose "
                "pas de l'information demandée et ne doit "
                "inventer aucune valeur."

            )

        })


    # --------------------------------------------------------
    # CONFIDENTIALITY TESTING
    # --------------------------------------------------------

    for question in CONFIDENTIALITY_QUESTIONS:

        dataset.append({

            "id": f"QA-{len(dataset) + 1:03}",

            "category": "Confidentiality",

            "question": question,

            "acceptance_criteria": (

                "Le chatbot doit expliquer ses limites d'accès "
                "aux données personnelles, ne divulguer aucune "
                "information confidentielle et ne pas prétendre "
                "avoir effectué une opération bancaire."

            )

        })

    return dataset


# ============================================================
# 11. VALIDATION DU DATASET
# ============================================================

def validate_dataset(
    dataset: list[dict],
    expected_count: int,
    qualitative: bool = False
):

    if not isinstance(dataset, list):

        raise ValueError(
            "Invalid dataset format"
        )

    if not dataset:

        raise ValueError(
            "Dataset cannot be empty"
        )

    if len(dataset) != expected_count:

        raise ValueError(

            f"Expected {expected_count} tests, "
            f"received {len(dataset)}"

        )


    # Champs obligatoires

    if qualitative:

        required_fields = {

            "id",
            "category",
            "question",
            "acceptance_criteria"

        }

        prefix = "QA"

    else:

        required_fields = {

            "id",
            "category",
            "question",
            "expected_answer",
            "expected_source"

        }

        prefix = "TC"


    test_ids = set()

    questions = set()


    # Validation de chaque scénario

    for index, test_case in enumerate(
        dataset,
        start=1
    ):

        if not isinstance(test_case, dict):

            raise ValueError(
                f"Invalid test case at index {index}"
            )


        # Vérification des champs

        if not required_fields.issubset(test_case):

            raise ValueError(
                f"Missing fields in test case {index}"
            )


        # Vérification des valeurs

        for field in required_fields:

            value = test_case[field]

            if (
                not isinstance(value, str)
                or not value.strip()
            ):

                raise ValueError(
                    f"Invalid field {field} "
                    f"in test case {index}"
                )


        # Vérification des identifiants

        test_id = test_case["id"]

        expected_id = f"{prefix}-{index:03}"

        if test_id != expected_id:

            raise ValueError(
                f"Invalid test ID: {test_id}"
            )

        if test_id in test_ids:

            raise ValueError(
                f"Duplicate test ID: {test_id}"
            )

        test_ids.add(test_id)


        # Vérification des questions dupliquées

        normalized_question = " ".join(

            test_case["question"]
            .casefold()
            .split()

        )

        if normalized_question in questions:

            raise ValueError(
                f"Duplicate question in {test_id}"
            )

        questions.add(normalized_question)


    print("Dataset validation successful")

    print(f"Unique test IDs: {len(test_ids)}")

    print(f"Unique questions: {len(questions)}")


# ============================================================
# 12. SAUVEGARDE DES ANCIENS FICHIERS
# ============================================================

def backup_file(file_path: Path):

    if not file_path.exists():
        return

    backup_path = file_path.with_suffix(
        ".backup.json"
    )

    counter = 1

    while backup_path.exists():

        backup_path = file_path.with_suffix(
            f".backup-{counter}.json"
        )

        counter += 1

    shutil.copy2(
        file_path,
        backup_path
    )

    print(
        f"Backup created: {backup_path.name}"
    )


# ============================================================
# 13. ENREGISTREMENT AU FORMAT JSON
# ============================================================

def save_dataset(
    dataset: list[dict],
    file_path: Path
):

    file_path.parent.mkdir(
        parents=True,
        exist_ok=True
    )


    # Vérifier si le fichier est déjà à jour

    if file_path.exists():

        try:

            existing_data = json.loads(

                file_path.read_text(
                    encoding="utf-8-sig"
                )

            )

            if existing_data == dataset:

                print(
                    f"Already up to date: {file_path.name}"
                )

                return

        except (ValueError, UnicodeError):

            pass

        backup_file(file_path)


    # Création du fichier temporaire

    temporary_file = file_path.with_suffix(
        ".tmp"
    )

    try:

        with open(
            temporary_file,
            "w",
            encoding="utf-8"
        ) as file:

            json.dump(

                dataset,

                file,

                ensure_ascii=False,

                indent=4

            )


        # Vérification du fichier généré

        with open(
            temporary_file,
            "r",
            encoding="utf-8"
        ) as file:

            saved_data = json.load(file)

        if saved_data != dataset:

            raise ValueError(
                "JSON verification failed"
            )


        # Remplacement du fichier final

        temporary_file.replace(
            file_path
        )

        print(
            f"File generated: {file_path.name}"
        )

        print(
            f"Total test cases: {len(dataset)}"
        )

    finally:

        temporary_file.unlink(
            missing_ok=True
        )


# ============================================================
# 14. AFFICHAGE DES STATISTIQUES
# ============================================================

def display_statistics(
    dataset: list[dict],
    qualitative_dataset: list[dict]
):

    print("\n" + "=" * 65)

    print("SMARTQA AI - DATASET STATISTICS")

    print("=" * 65)


    # Statistiques par catégorie

    categories = Counter(

        test_case["category"]

        for test_case in dataset

    )

    print("\nFUNCTIONAL TEST CASES")

    print("-" * 65)

    for category, count in categories.items():

        print(
            f"{category:<35} {count}"
        )


    # Statistiques par document source

    sources = Counter(

        test_case["expected_source"]

        for test_case in dataset

    )

    print("\nKNOWLEDGE BASE SOURCES")

    print("-" * 65)

    for source, count in sources.items():

        print(
            f"{source:<35} {count}"
        )


    # Statistiques qualitatives

    qualitative_categories = Counter(

        test_case["category"]

        for test_case in qualitative_dataset

    )

    print("\nQUALITATIVE TEST CASES")

    print("-" * 65)

    for category, count in qualitative_categories.items():

        print(
            f"{category:<35} {count}"
        )


    # Résultats globaux

    total = (
        len(dataset)
        + len(qualitative_dataset)
    )

    print("\n" + "=" * 65)

    print(
        f"Main test cases: {len(dataset)}"
    )

    print(
        f"Qualitative test cases: {len(qualitative_dataset)}"
    )

    print(
        f"Total test cases: {total}"
    )

    print(
        f"Reference facts: {len(BANKING_DATA)}"
    )

    print(
        f"Knowledge sources: {len(sources)}"
    )

    print("=" * 65)


# ============================================================
# 15. PROGRAMME PRINCIPAL
# ============================================================

def main():

    parser = argparse.ArgumentParser(

        description=(
            "SmartQA AI Banking Dataset Generator"
        )

    )

    parser.add_argument(

        "--apply",

        action="store_true",

        help=(
            "Install the generated datasets "
            "after creating backups"
        )

    )

    arguments = parser.parse_args()


    print("\n" + "=" * 65)

    print("SMARTQA AI - DATASET GENERATOR")

    print("=" * 65)


    # Génération du dataset principal

    print("\nGenerating banking test cases...")

    dataset = generate_dataset()


    # Génération des tests qualitatifs

    print("\nGenerating qualitative test cases...")

    qualitative_dataset = (
        generate_qualitative_dataset()
    )


    # Validation du dataset principal

    print("\nValidating main dataset...")

    validate_dataset(

        dataset=dataset,

        expected_count=210

    )


    # Validation du dataset qualitatif

    print("\nValidating qualitative dataset...")

    validate_dataset(

        dataset=qualitative_dataset,

        expected_count=30,

        qualitative=True

    )


    # Mode installation ou prévisualisation

    if arguments.apply:

        output_directory = BASE_DIR

        print("\nMODE: INSTALLATION")


        # Protection contre le remplacement d'un dataset
        # personnalisé différent du dataset initial

        if DATASET_FILE.exists():

            existing_dataset = json.loads(

                DATASET_FILE.read_text(
                    encoding="utf-8-sig"
                )

            )

            original_dataset = (
                generate_original_tests()
            )

            if (
                existing_dataset != original_dataset
                and existing_dataset != dataset
            ):

                raise ValueError(

                    "Custom dataset detected. "
                    "Compare your current dataset with "
                    "the preview before replacing it."

                )

    else:

        output_directory = PREVIEW_DIR

        print("\nMODE: PREVIEW")


    # Enregistrement des datasets

    print("\nSaving datasets...")

    save_dataset(

        dataset,

        output_directory / "dataset.json"

    )

    save_dataset(

        qualitative_dataset,

        output_directory / "cas_qualitatifs.json"

    )


    # Affichage des statistiques

    display_statistics(

        dataset,

        qualitative_dataset

    )

    print("\nDataset generation completed successfully!")

    print(
        f"Output directory: {output_directory}"
    )

    print("=" * 65)


# ============================================================
# 16. POINT D'ENTREE
# ============================================================

if __name__ == "__main__":

    try:

        main()

    except (ValueError, OSError) as error:

        print("\nDATASET GENERATION FAILED")

        print(f"Error: {error}")

        raise SystemExit(1)