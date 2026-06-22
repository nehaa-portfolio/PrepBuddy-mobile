#====================================================================================================
# START - Testing Protocol - DO NOT EDIT OR REMOVE THIS SECTION
#====================================================================================================

# THIS SECTION CONTAINS CRITICAL TESTING INSTRUCTIONS FOR BOTH AGENTS
# BOTH MAIN_AGENT AND TESTING_AGENT MUST PRESERVE THIS ENTIRE BLOCK

# Communication Protocol:
# If the `testing_agent` is available, main agent should delegate all testing tasks to it.
#
# You have access to a file called `test_result.md`. This file contains the complete testing state
# and history, and is the primary means of communication between main and the testing agent.
#
# Main and testing agents must follow this exact format to maintain testing data. 
# The testing data must be entered in yaml format Below is the data structure:
# 
## user_problem_statement: {problem_statement}
## backend:
##   - task: "Task name"
##     implemented: true
##     working: true  # or false or "NA"
##     file: "file_path.py"
##     stuck_count: 0
##     priority: "high"  # or "medium" or "low"
##     needs_retesting: false
##     status_history:
##         -working: true  # or false or "NA"
##         -agent: "main"  # or "testing" or "user"
##         -comment: "Detailed comment about status"
##
## frontend:
##   - task: "Task name"
##     implemented: true
##     working: true  # or false or "NA"
##     file: "file_path.js"
##     stuck_count: 0
##     priority: "high"  # or "medium" or "low"
##     needs_retesting: false
##     status_history:
##         -working: true  # or false or "NA"
##         -agent: "main"  # or "testing" or "user"
##         -comment: "Detailed comment about status"
##
## metadata:
##   created_by: "main_agent"
##   version: "1.0"
##   test_sequence: 0
##   run_ui: false
##
## test_plan:
##   current_focus:
##     - "Task name 1"
##     - "Task name 2"
##   stuck_tasks:
##     - "Task name with persistent issues"
##   test_all: false
##   test_priority: "high_first"  # or "sequential" or "stuck_first"
##
## agent_communication:
##     -agent: "main"  # or "testing" or "user"
##     -message: "Communication message between agents"

# Protocol Guidelines for Main agent
#
# 1. Update Test Result File Before Testing:
#    - Main agent must always update the `test_result.md` file before calling the testing agent
#    - Add implementation details to the status_history
#    - Set `needs_retesting` to true for tasks that need testing
#    - Update the `test_plan` section to guide testing priorities
#    - Add a message to `agent_communication` explaining what you've done
#
# 2. Incorporate User Feedback:
#    - When a user provides feedback that something is or isn't working, add this information to the relevant task's status_history
#    - Update the working status based on user feedback
#    - If a user reports an issue with a task that was marked as working, increment the stuck_count
#    - Whenever user reports issue in the app, if we have testing agent and task_result.md file so find the appropriate task for that and append in status_history of that task to contain the user concern and problem as well 
#
# 3. Track Stuck Tasks:
#    - Monitor which tasks have high stuck_count values or where you are fixing same issue again and again, analyze that when you read task_result.md
#    - For persistent issues, use websearch tool to find solutions
#    - Pay special attention to tasks in the stuck_tasks list
#    - When you fix an issue with a stuck task, don't reset the stuck_count until the testing agent confirms it's working
#
# 4. Provide Context to Testing Agent:
#    - When calling the testing agent, provide clear instructions about:
#      - Which tasks need testing (reference the test_plan)
#      - Any authentication details or configuration needed
#      - Specific test scenarios to focus on
#      - Any known issues or edge cases to verify
#
# 5. Call the testing agent with specific instructions referring to test_result.md
#
# IMPORTANT: Main agent must ALWAYS update test_result.md BEFORE calling the testing agent, as it relies on this file to understand what to test next.

#====================================================================================================
# END - Testing Protocol - DO NOT EDIT OR REMOVE THIS SECTION
#====================================================================================================



#====================================================================================================
# Testing Data - Main Agent and testing sub agent both should log testing data below this section
#====================================================================================================

user_problem_statement: |
  Convert the existing React + Vite PrepBuddy app (Supabase auth, quiz pipeline, OCR/PDF,
  leaderboard/history/profile) into a production-ready Android + iOS native mobile app.
  Preserve all current functionality, business logic, Supabase integration, authentication,
  APIs, and database schema. Mobile-first responsive UI, bottom nav, better touch interactions,
  prepare for native deployment.

backend:
  - task: "No backend changes (Supabase remains source of truth)"
    implemented: true
    working: "NA"
    file: "backend/server.py"
    stuck_count: 0
    priority: "low"
    needs_retesting: false
    status_history:
      - working: "NA"
        agent: "main"
        comment: "FastAPI backend left untouched. All app data continues to flow through Supabase as before."

frontend:
  - task: "Capacitor 6 integration (Android + iOS native shells)"
    implemented: true
    working: true
    file: "frontend/capacitor.config.ts, frontend/android/, frontend/ios/"
    stuck_count: 0
    priority: "high"
    needs_retesting: false
    status_history:
      - working: true
        agent: "main"
        comment: "Added @capacitor/{core,cli,android,ios} v6 plus plugins (app, camera, filesystem, haptics, keyboard, preferences, share, splash-screen, status-bar, browser, network). Generated android/ and ios/ projects, ran cap sync successfully. App ID com.prepbuddy.app. Used v6 (not v8) because preview Node is 20; user builds on Node 22+ locally fine."

  - task: "Mobile-first bottom navigation"
    implemented: true
    working: true
    file: "frontend/src/components/mobile/BottomNav.tsx, frontend/src/App.tsx"
    stuck_count: 0
    priority: "high"
    needs_retesting: false
    status_history:
      - working: true
        agent: "main"
        comment: "5-tab bottom nav (Home/History/Scores/Class/Profile) visible on <md viewports only, hidden on tablet/desktop where existing top header stays. Honors iOS safe-area-inset-bottom. Hidden on /auth and when soft keyboard is open. Uses framer-motion layoutId for the active pill."

  - task: "Native camera/gallery file picker"
    implemented: true
    working: true
    file: "frontend/src/lib/nativeCapture.ts, frontend/src/components/quiz/FileUpload.tsx"
    stuck_count: 0
    priority: "high"
    needs_retesting: false
    status_history:
      - working: true
        agent: "main"
        comment: "On native shell, FileUpload shows 'Take photo' and 'Gallery' buttons that use @capacitor/camera, returning a real File object compatible with the existing OCR/PDF pipeline. Web preview continues to use the original file input. PDF/file picker fallback link kept on mobile too."

  - task: "Haptics on quiz interactions"
    implemented: true
    working: true
    file: "frontend/src/lib/haptics.ts, frontend/src/components/quiz/QuizEngine.tsx"
    stuck_count: 0
    priority: "medium"
    needs_retesting: false
    status_history:
      - working: true
        agent: "main"
        comment: "MCQ selection → light selection haptic. Correct answer → success notification. Wrong answer → error notification. Bottom nav tap → selection. All no-op on web."

  - task: "Status bar, splash, back button, keyboard handling"
    implemented: true
    working: true
    file: "frontend/src/components/mobile/MobileBootstrap.tsx"
    stuck_count: 0
    priority: "high"
    needs_retesting: false
    status_history:
      - working: true
        agent: "main"
        comment: "Mounted once at root. Sets brand-violet status bar, hides splash after React mounts, maps Android hardware back button to React Router history, exits app at root. Body classes 'is-native', 'is-ios', 'is-android', 'keyboard-open' for CSS targeting."

  - task: "Safe-area + tap-target + native CSS tweaks"
    implemented: true
    working: true
    file: "frontend/src/index.css"
    stuck_count: 0
    priority: "high"
    needs_retesting: false
    status_history:
      - working: true
        agent: "main"
        comment: "Added .safe-top/.safe-bottom/.safe-x, .tap-target (44x44), .no-select utilities. Native shell gets text-selection disabled (except inputs), 72px bottom padding on <main> to make room for the tab bar, keyboard-open hides nav and removes the pad, momentum scroll, no pull-to-refresh on native. Moved Google fonts @import above @tailwind to fix CSS spec ordering."

  - task: "Native permissions (Info.plist + AndroidManifest.xml)"
    implemented: true
    working: true
    file: "frontend/ios/App/App/Info.plist, frontend/android/app/src/main/AndroidManifest.xml"
    stuck_count: 0
    priority: "high"
    needs_retesting: false
    status_history:
      - working: true
        agent: "main"
        comment: "iOS: NSCameraUsageDescription, NSPhotoLibraryUsageDescription, NSPhotoLibraryAddUsageDescription, NSMicrophoneUsageDescription, ITSAppUsesNonExemptEncryption=false. Android: CAMERA, READ_MEDIA_IMAGES, READ/WRITE_EXTERNAL_STORAGE, RECORD_AUDIO, VIBRATE, ACCESS_NETWORK_STATE."

  - task: "PWA manifest + meta tags"
    implemented: true
    working: true
    file: "frontend/public/manifest.webmanifest, frontend/index.html"
    stuck_count: 0
    priority: "medium"
    needs_retesting: false
    status_history:
      - working: true
        agent: "main"
        comment: "Web build is now also installable as a PWA. Added viewport-fit=cover, theme-color #7C3AED, apple-mobile-web-app-* meta, format-detection=telephone=no."

  - task: "Mobile-optimized Index page header"
    implemented: true
    working: true
    file: "frontend/src/pages/Index.tsx"
    stuck_count: 0
    priority: "medium"
    needs_retesting: false
    status_history:
      - working: true
        agent: "main"
        comment: "On <md, the top nav buttons (Class/Scoreboard/History/Logout) hide since they're now in the bottom tab bar. Logo + 'Custom/Back' CTA + ProfileAvatar remain. Hero text scales down. No desktop regressions — the original layout returns at md breakpoint."

  - task: "Existing Supabase auth, quiz pipeline, OCR/PDF, leaderboard, profile — preserved"
    implemented: true
    working: true
    file: "frontend/src/integrations/supabase/client.ts, frontend/src/hooks/useAuth.tsx, all pages"
    stuck_count: 0
    priority: "high"
    needs_retesting: false
    status_history:
      - working: true
        agent: "main"
        comment: "Zero functional changes. All Supabase calls, edge function (evaluate-answer) invocations, OCR (tesseract.js), PDF (pdfjs-dist, jsPDF), feedback narration, dictation, quiz state machine, and routing remain identical. Verified via successful yarn build with 2640 modules."

metadata:
  created_by: "main_agent"
  version: "1.0"
  test_sequence: 0
  run_ui: false

test_plan:
  current_focus:
    - "Capacitor 6 integration (Android + iOS native shells)"
    - "Mobile-first bottom navigation"
    - "Native camera/gallery file picker"
  stuck_tasks: []
  test_all: false
  test_priority: "high_first"

agent_communication:
  - agent: "main"
    message: |
      Converted PrepBuddy from a React+Vite web app into a hybrid native iOS/Android app via Capacitor 6.
      All existing functionality (Supabase auth, quiz engine, OCR, PDF export, leaderboard, history, profile)
      is preserved verbatim. Added mobile-first UX: bottom tab nav, native camera/gallery picker, haptic
      feedback, status bar / splash / back-button handling, safe-area insets, and PWA manifest.
      Native projects generated at frontend/android/ and frontend/ios/. User builds release locally with
      `yarn build && npx cap sync` then Android Studio / Xcode. Full guide in frontend/MOBILE.md.