import { UUID } from "./commonTypes";

export type AccId = number;

interface answer {
    answer_text: string;
    answer_id: UUID;
}
interface answerSubmit{
    answer_text: string;
    answer_id: UUID;
    is_selected: boolean;
}

interface question {
    question_text: string;
    answer_list: Array<answer>;
    question_id: UUID;
    difficulty: 2;
    direction: string;
    skill: string;
    ability: string;
}
interface questionSubmit {
    question_text: string;
    answers: Array<answerSubmit>;
    position: string;
    question_id: UUID;
    difficulty: 2;
    direction: string;
    skill: string;
    ability: string;
}

export interface Test {
    test: Array<question>;
}

export interface SubmitAttenpt {
    attempt_id: UUID;
    questions: questionSubmit;
    timeEnd: Date;
    direction: string;
    skill: string;
    target: string;
    self_rating: number;
}