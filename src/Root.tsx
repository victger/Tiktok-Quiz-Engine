import React from "react";
import { CalculateMetadataFunction, Composition } from "remotion";
import "./fonts";
import { quizSchema, QuizData } from "./engine/schema";
import { FPS, getTotalDurationFrames, setQuiz, VIDEO_HEIGHT, VIDEO_WIDTH } from "./engine/timing";
import { QuizVideo } from "./QuizVideo";

// La durée dépend du quiz édité dans Studio.
const calculateMetadata: CalculateMetadataFunction<QuizData> = ({ props }) => {
  setQuiz(props);
  return { durationInFrames: getTotalDurationFrames() };
};

// Le quiz s'édite dans Remotion Studio (panneau « Props »), puis « Save » réécrit defaultProps ci-dessous.
export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition
        id="Quiz"
        component={QuizVideo}
        schema={quizSchema}
        calculateMetadata={calculateMetadata}
        durationInFrames={1}
        fps={FPS}
        width={VIDEO_WIDTH}
        height={VIDEO_HEIGHT}
        defaultProps={{
          meta: { ttsVoice: "fr-FR-HenriNeural", subtitles: true },
          timing: {
            introSeconds: 0,
            outroSeconds: 0,
            engagementSeconds: 0,
            displaySeconds: 5,
            revealSeconds: 1,
            transitionSeconds: 0,
          },
          intro: {
            audioText: "[excited:high] Tu crois connaître le foot ?",
            hookLine1: "Tu connais",
            hookLine2: "le foot ?",
            hookImpact: "PROUVE-LE !",
          },
          outro: {
            audioText: "[cheerful:high] Bien joué ! Abonne-toi pour plus de quiz football !",
            loopHint: "Recommence depuis le début !",
          },
          engagementScene: {
            audioText: "",
            title: "Tu as aimé ?",
            likeLabel: "Like 👍",
            likeSubtitle: "Si tu as tout bon",
            followLabel: "Abonne-toi 🔔",
            followSubtitle: "Pour le prochain quiz",
            progressText: "Partage à tes amis !",
          },
          texts: { nextQuestion: "Question suivante", correctAnswer: "Bonne réponse !" },
          questions: [
            {
              question: "Combien de Ballons d'Or Messi a-t-il remportés ?",
              questionImage: "public/media/ballon_d_or.png",
              category: "Stats",
              answers: ["6", "7", "8", "9"],
              answerImages: [null, null, null, null],
              correctIndex: 2,
              questionAudio: "[cheerful:medium] Défi foot ! Es-tu un footix ?",
              revealAudio: "[excited:high] Huit !",
              entertainment: "[cheerful:high] C'est le GOAT en vrai !",
            },
            {
              question: "Quel club a remporté le plus de Ligues des Champions ?",
              questionImage: "public/media/ligue_des_champions.png",
              category: "Clubs",
              answers: ["Real Madrid", "FC Barcelone", "Bayern Munich", "Liverpool FC"],
              answerImages: [
                "public/media/real_madrid.webp",
                "public/media/fc_barcelone.png",
                "public/media/bayern_munich.png",
                "public/media/liverpool.png",
              ],
              correctIndex: 0,
              questionAudio: "[cheerful:medium] Quel club selon toi ?",
              revealAudio: "[excited:high] Le Real Madrid !",
              entertainment: "[excited:medium] Abonne-toi pour ne rien rater !",
            },
            {
              question: "Qui est ce joueur ?",
              category: "Joueur",
              questionImage: "public/media/mbappe_noisette.png",
              answers: ["Kylian Mbappé", "Ousmane Dembélé", "Antoine Griezmann", "Marcus Thuram"],
              answerImages: [
                "public/media/mbappe.webp",
                "public/media/dembele.webp",
                "public/media/griezmann.webp",
                "public/media/upamecano.webp",
              ],
              correctIndex: 0,
              questionAudio: "[excited:high] Qui est ce joueur ?",
              revealAudio: "[excited:high] Kylian Mbappé !",
              entertainment: "[cheerful:high] La noisette !",
            },
            {
              question: "Qui a marqué le but en or de l'Euro 2000 ?",
              category: "Histoire",
              questionImage: "public/media/euro_2000.png",
              answers: ["Zinedine Zidane", "David Trezeguet", "Thierry Henry", "Patrick Vieira"],
              answerImages: [
                "public/media/zidane.jpg",
                "public/media/trezeguet.webp",
                "public/media/henry.webp",
                "public/media/patrick_vieira.webp",
              ],
              correctIndex: 1,
              questionAudio: "[cheerful:medium] Tu penses à qui ?",
              revealAudio: "[excited:high] David Trezeguet !",
              entertainment: "[cheerful:high] Like si tu veux plus de quiz foot !",
            },
            {
              question: "Dans quel club Erling Haaland a-t-il explosé avant City ?",
              questionImage: "public/media/haaland.webp",
              category: "Parcours",
              answers: ["RB Salzburg", "Molde FK", "Leeds United", "Borussia Dortmund"],
              answerImages: [
                "public/media/salzburg.svg",
                "public/media/molde.png",
                "public/media/leeds.png",
                "public/media/dortmund.png",
              ],
              correctIndex: 3,
              questionAudio: "[cheerful:medium] Dans quel club selon toi ?",
              revealAudio: "[excited:high] Borussia Dortmund !",
              entertainment: "[excited:high] Il avait marqué neuf buts en un match !",
            },
            {
              question: "Quelle est la nationalité de Cristiano Ronaldo ?",
              questionImage: "public/media/ronaldo.webp",
              category: "Joueur",
              answers: ["Espagnole", "Brésilienne", "Portugaise", "Italienne"],
              answerImages: [
                "public/media/espagne.webp",
                "public/media/bresil.png",
                "public/media/portugal.webp",
                "public/media/italie.png",
              ],
              correctIndex: 2,
              questionAudio: "[cheerful:medium] Quelle est la nationalité de Cristiano Ronaldo ?",
              revealAudio: "[excited:high] Portugais !",
              entertainment: "[cheerful:high] Le mec a fait cinq Coupes du Monde !",
            },
            {
              question: "Quel surnom porte Kevin De Bruyne ?",
              questionImage: "public/media/de_bruyne.webp",
              category: "Joueur",
              answers: ["Le Roi Kevin", "Magic Kev", "El Bruy", "KDB"],
              answerImages: [null, null, null, null],
              correctIndex: 3,
              questionAudio: "[cheerful:medium] Quel surnom porte Kevin De Bruyne ?",
              revealAudio: "[excited:high] C'est KDB !",
              entertainment: "[cheerful:high] Très connu pour ses passes décisives !",
            },
            {
              question: 'Qui a inventé la technique du "Panenka" ?',
              category: "Histoire",
              answers: ["Antonín Panenka", "Michel Platini", "Johan Cruyff", "Franz Beckenbauer"],
              answerImages: [
                "public/media/panenka.jpg",
                "public/media/michel_platini.jpg",
                "public/media/johan_cruyff.webp",
                "public/media/backenbauer.jpg",
              ],
              correctIndex: 0,
              questionAudio:
                "[cheerful:medium] Qui a inventé la technique du penalty dite Panenka ?",
              revealAudio: "[excited:high] Antonín Panenka",
              entertainment: "[cheerful:high] Dernière question, te trompe pas !",
            },
          ],
        }}
      />
    </>
  );
};
