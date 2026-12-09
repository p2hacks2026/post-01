// 経過時間を最後に始めた時刻（サーバーの時計の epoch ミリ秒）で、止まっているときは null
export type PresenterTimer = { timerStartedAt: number | null };
