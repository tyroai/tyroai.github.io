export const loadMeeting = () => import("./meeting/MeetingDialog")

export const preloadMeeting = () => {
  loadMeeting().catch(() => {})
}
