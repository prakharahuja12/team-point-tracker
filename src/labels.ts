export interface BiText {
  en: string;
  hi: string;
}

export const LABELS = {
  appTitle: { en: 'Team Points Tracker', hi: 'टीम पॉइंट्स ट्रैकर' },
  hindiToggle: { en: 'Hindi Labels', hi: 'हिंदी लेबल' },
  tabs: {
    teams: { en: 'Teams & Members', hi: 'टीमें और सदस्य' },
    tasks: { en: 'Tasks', hi: 'कार्य' },
    completion: { en: 'Mark Completion', hi: 'कार्य पूर्ण करें' },
    memberLeaderboard: { en: 'Member Leaderboard', hi: 'सदस्य लीडरबोर्ड' },
    teamLeaderboard: { en: 'Team Leaderboard', hi: 'टीम लीडरबोर्ड' },
  },
  teamsSection: {
    heading: { en: 'Teams', hi: 'टीमें' },
    addTeam: { en: 'Add Team', hi: 'नई टीम जोड़ें' },
    teamName: { en: 'Team Name', hi: 'टीम का नाम' },
    teamPlaceholder: { en: 'e.g., Team Aarambh', hi: 'उदा., टीम आरंभ' },
    deleteTeam: { en: 'Delete Team', hi: 'टीम हटाएं' },
    noTeams: { en: 'No teams added yet. Create your first team above.', hi: 'अभी कोई टीम नहीं जोड़ी गई है।' },
    mentorTab: { en: 'Mentor', hi: 'मेंटर' },
    mentorName: { en: 'Team Mentor', hi: 'टीम मेंटर' },
    mentorPlaceholder: { en: 'e.g., Prof. Rahul Verma (optional)', hi: 'उदा., प्रो. राहुल वर्मा (वैकल्पिक)' },
    mentorNote: { en: 'Mentor Role / Note', hi: 'मेंटर भूमिका / नोट' },
    mentorNotePlaceholder: { en: 'e.g., Weekly review & guidance lead', hi: 'उदा., साप्ताहिक समीक्षा और मार्गदर्शन' },
    noMentor: { en: 'No mentor assigned to this team yet.', hi: 'इस टीम के लिए अभी कोई मेंटर नहीं जोड़ा गया है।' },
    assignMentor: { en: 'Assign Mentor', hi: 'मेंटर जोड़ें' },
    editMentor: { en: 'Edit Mentor', hi: 'मेंटर बदलें' },
  },
  membersSection: {
    heading: { en: 'Members', hi: 'सदस्य' },
    addMember: { en: 'Add Member', hi: 'सदस्य जोड़ें' },
    memberName: { en: 'Member Name', hi: 'सदस्य का नाम' },
    memberPlaceholder: { en: 'e.g., Ananya Sharma', hi: 'उदा., अनन्या शर्मा' },
    selectTeam: { en: 'Select Team', hi: 'टीम चुनें' },
    noMembers: { en: 'No members in this team yet.', hi: 'इस टीम में अभी कोई सदस्य नहीं है।' },
    needTeamFirst: { en: 'Add a team first before adding members.', hi: 'सदस्य जोड़ने से पहले एक टीम बनाएं।' },
  },
  tasksSection: {
    heading: { en: 'Tasks', hi: 'कार्य सूची' },
    addTask: { en: 'Add Task', hi: 'नया कार्य जोड़ें' },
    taskName: { en: 'Task Name', hi: 'कार्य का नाम' },
    taskPlaceholder: { en: 'e.g., Poster Making', hi: 'उदा., पोस्टर बनाना' },
    pointsValue: { en: 'Points', hi: 'अंक' },
    pointsType: { en: 'Points Type', hi: 'अंक प्रकार' },
    fixedPoints: { en: 'Fixed Points', hi: 'निश्चित अंक' },
    variablePoints: { en: 'Varying (Mentor decides)', hi: 'परिवर्तनशील (मेंटर तय करें)' },
    variableShort: { en: 'Varies (Mentor decides)', hi: 'मेंटर तय करें' },
    allTasks: { en: 'All Tasks', hi: 'सभी कार्य' },
    noTasks: { en: 'No tasks added yet. Add your first task above.', hi: 'अभी कोई कार्य नहीं जोड़ा गया है।' },
    searchTask: { en: 'Search tasks...', hi: 'कार्य खोजें...' },
    noMatchingTasks: { en: 'No tasks match your search.', hi: 'आपकी खोज से कोई कार्य मेल नहीं खाया।' },
  },
  completionSection: {
    heading: { en: 'Mark Task Completion', hi: 'कार्य पूर्ण चिह्नित करें' },
    subtitle: {
      en: 'Mark completed tasks for each member. Each task can be completed once per member and undone anytime.',
      hi: 'प्रत्येक सदस्य के पूर्ण कार्य चिह्नित करें। हर कार्य एक बार पूरा किया जा सकता है।',
    },
    allTeams: { en: 'All Teams', hi: 'सभी टीमें' },
    searchMember: { en: 'Search member...', hi: 'सदस्य खोजें...' },
    markCompleted: { en: 'Mark Completed', hi: 'पूर्ण करें' },
    completed: { en: 'Completed', hi: 'पूर्ण' },
    undo: { en: 'Undo', hi: 'वापस लें' },
    tasksDone: { en: 'tasks done', hi: 'कार्य पूर्ण' },
  },
  leaderboards: {
    memberHeading: { en: 'Member Leaderboard', hi: 'सदस्य लीडरबोर्ड' },
    memberSubtitle: {
      en: 'All members ranked from highest to lowest total points.',
      hi: 'कुल अंकों के अनुसार सभी सदस्यों की रैंकिंग।',
    },
    teamHeading: { en: 'Team Leaderboard', hi: 'टीम लीडरबोर्ड' },
    teamSubtitle: {
      en: 'All teams ranked by the combined points of their members.',
      hi: 'सभी सदस्यों के कुल अंकों के आधार पर टीमों की रैंकिंग।',
    },
    rank: { en: 'Rank', hi: 'रैंक' },
    name: { en: 'Name', hi: 'नाम' },
    team: { en: 'Team', hi: 'टीम' },
    teamName: { en: 'Team Name', hi: 'टीम का नाम' },
    memberCount: { en: 'Number of Members', hi: 'सदस्यों की संख्या' },
    totalPoints: { en: 'Total Points', hi: 'कुल अंक' },
    leadingTeam: { en: 'Leading Team', hi: 'शीर्ष टीम' },
    gold: { en: 'Gold', hi: 'स्वर्ण' },
    silver: { en: 'Silver', hi: 'रजत' },
    bronze: { en: 'Bronze', hi: 'कांस्य' },
  },
  actions: {
    edit: { en: 'Edit', hi: 'बदलें' },
    save: { en: 'Save', hi: 'सहेजें' },
    cancel: { en: 'Cancel', hi: 'रद्द करें' },
    remove: { en: 'Remove', hi: 'हटाएं' },
    delete: { en: 'Delete', hi: 'हटाएं' },
    pts: { en: 'pts', hi: 'अंक' },
    resetAll: { en: 'Reset All Data', hi: 'सारा डेटा रीसेट करें' },
    confirmReset: { en: 'Yes, Reset Everything', hi: 'हां, सब रीसेट करें' },
    loadSample: { en: 'Load Sample Data', hi: 'उदाहरण डेटा लोड करें' },
    exportPdf: { en: 'Export PDF', hi: 'PDF डाउनलोड करें' },
  },
  footer: {
    savedLocally: {
      en: 'Synced live across all devices via cloud database.',
      hi: 'सभी डिवाइस पर क्लाउड डेटाबेस के ज़रिए लाइव सिंक किया गया।',
    },
  },
  panel: {
    adminPanel: { en: 'Admin Panel', hi: 'एडमिन पैनल' },
    userPanel: { en: 'User Panel', hi: 'यूज़र पैनल' },
    adminLoggedIn: { en: 'Admin Logged In', hi: 'एडमिन लॉग इन' },
    adminDesc: {
      en: 'Admin logged in · Edit teams, tasks, and mark completions',
      hi: 'एडमिन लॉग इन · टीमें, कार्य बदलें और पूर्ण चिह्नित करें',
    },
    userDesc: {
      en: 'User Panel (read-only) · Standings, tasks, and team rosters',
      hi: 'यूज़र पैनल (केवल देखने के लिए) · लीडरबोर्ड, कार्य और टीमें',
    },
    adminLogin: { en: 'Admin Panel Login', hi: 'एडमिन पैनल लॉगिन' },
    enterPassword: { en: 'Admin Access Code', hi: 'एडमिन एक्सेस कोड' },
    changePassword: { en: 'Change Code', hi: 'कोड बदलें' },
    setupCode: { en: 'Set Admin Access Code', hi: 'एडमिन कोड सेट करें' },
    login: { en: 'Log In', hi: 'लॉग इन करें' },
    logout: { en: 'Log Out', hi: 'लॉग आउट' },
  },
} as const;

export function formatBi(text: BiText, showHindi: boolean): string {
  return showHindi ? `${text.en} (${text.hi})` : text.en;
}
