'use client';

import { createContext, useContext, useEffect, useState } from 'react';

type Language = 'en' | 'km';

interface LanguageContextType {
    language: Language;
    /** Locale for dates */
    locale: string;
    setLanguage: (lang: Language) => void;
    t: (key: string) => string;
}

// Comprehensive translations
const translations: Record<Language, Record<string, string>> = {
    en: {
        // App
        'app.name': 'I-Tracker',

        // Navigation
        'nav.home': 'Home',
        'nav.insights': 'Insights',
        'nav.report': 'Report',
        'report.title': 'Report',
        'report.pdf': 'Save as PDF',
        'report.csv': 'Excel (CSV)',
        'report.exportHint': 'For PDF, choose “Save as PDF” in the window that opens.',
        'report.month': 'Month',
        'report.year': 'Year',
        'report.custom': 'Dates',
        'report.previous': 'Earlier',
        'report.next': 'Later',
        'report.left': 'Money left',
        'report.versus': 'vs',
        'report.allTransactions': 'All transactions',
        'report.details': 'Details',
        'report.createdOn': 'Created on',
        'report.empty': 'No transactions in this period',
        'report.emptyHint': 'Choose another month, year or dates.',
        'nav.categories': 'Categories',
        'nav.profile': 'Profile',

        // Dashboard
        'dashboard.title': 'Dashboard',
        'dashboard.welcome': 'Welcome back,',
        'dashboard.totalBalance': 'Balance',
        'dashboard.income': 'Income',
        'dashboard.expense': 'Expense',
        'dashboard.profit': 'Profit',
        'dashboard.thisMonth': 'This Month',
        'dashboard.spending': 'Spending',
        'dashboard.recentTransactions': 'Recent Transactions',
        'dashboard.seeAll': 'See All',
        'dashboard.noTransactions': 'No transactions yet',
        'dashboard.addFirst': 'Add your first transaction to get started',

        // Transactions
        'transactions.title': 'Insights',
        'transactions.search': 'Search transactions...',
        'transactions.addTransaction': 'Add Transaction',
        'transactions.noTransactions': 'No transactions found',
        'transactions.tryAdjusting': 'Try adjusting filters or add a new one.',
        'transactions.income': 'Income',
        'transactions.expense': 'Expense',
        'transactions.amount': 'Amount',
        'transactions.category': 'Category',
        'transactions.date': 'Date',
        'transactions.note': 'Note',
        'transactions.noteOptional': 'Note (Optional)',
        'transactions.details': 'Details...',
        'transactions.selectCategory': 'Select Category',
        'transactions.subCategory': 'Sub-category',
        'transactions.selectSubCategory': 'Select Sub-category',
        'transactions.none': 'None',
        'transactions.newTransaction': 'New Transaction',
        'transactions.editTransaction': 'Edit Transaction',
        'transactions.deleteTransaction': 'Delete Transaction',
        'transactions.deleteConfirm': 'Are you sure you want to delete this transaction? This action cannot be undone.',
        'transactions.saving': 'Saving...',
        'transactions.save': 'Save Transaction',

        // Categories
        'categories.title': 'Categories',
        'categories.search': 'Search categories',
        'categories.expense': 'Expense Categories',
        'categories.income': 'Income Categories',
        'categories.noCategories': 'No categories found',
        'categories.add': 'Add',
        'categories.newCategory': 'New Category',
        'categories.editCategory': 'Edit Category',
        'categories.deleteCategory': 'Delete Category?',
        'categories.deleteConfirm': 'Transactions related to this category might lose their label.',
        'categories.name': 'Name',
        'categories.namePlaceholder': 'e.g. Groceries',
        'categories.parentCategory': 'Parent Category (Optional)',
        'categories.selectParent': 'Select Parent...',
        'categories.parentHint': 'Select a parent to make this a subcategory.',
        'categories.noneTopLevel': 'None (Top Level)',

        // Profile
        'profile.title': 'Profile',
        'profile.appearance': 'Appearance',
        'profile.darkMode': 'Dark mode',
        'profile.language': 'Language',
        'profile.categories': 'Categories',
        'profile.logout': 'Log Out',
        'profile.preferences': 'Preferences',
        'profile.account': 'Account',
        'categories.oneSub': 'sub-category',
        'categories.manySubs': 'sub-categories',
        'categories.emptyHint': 'Add a category to organize your money',
        'profile.shortcuts': 'Your data',
        'profile.help': 'Help',
        'profile.categoriesHint': 'Add, rename or remove categories',
        'profile.reportHint': 'View your report, or save it as PDF or Excel',
        'profile.clearCache': 'Clear cache',
        'profile.clearCacheHint': 'Fixes old data or photos. You stay logged in.',
        'profile.clearing': 'Clearing...',
        'profile.cacheCleared': 'Cache cleared. You are seeing the latest data.',
        'profile.clearCacheError': 'Could not clear the cache. Check your connection and try again.',
        'profile.logoutConfirm': 'You will need to log in again to see your data.',
        'profile.loggingOut': 'Logging out...',

        // Common
        'common.save': 'Save',
        'common.cancel': 'Cancel',
        'common.delete': 'Delete',
        'common.edit': 'Edit',
        'common.add': 'Add',
        'common.loading': 'Loading...',
        'common.deleting': 'Deleting...',
        'common.error': 'Error',
        'common.success': 'Success',
        'common.confirm': 'Confirm',
        'common.uncategorized': 'Uncategorized',

        // FAB
        'fab.addExpense': 'Add Expense',
        'fab.addIncome': 'Add Income',

        // Chart
        'chart.noData': 'No activity in this period',

        // Shared UI, filters, files, profile, dashboard
        'common.close': 'Close',
        'common.retry': 'Try again',
        'common.loadError': 'Could not load your data. Check your connection and try again.',
        'common.saveError': 'Could not save. Please try again.',
        'common.deleteError': 'Could not delete. Please try again.',
        'calendar.previousMonth': 'Previous month',
        'calendar.nextMonth': 'Next month',
        'period.label': 'Period',
        'period.all': 'All time',
        'period.today': 'Today',
        'period.yesterday': 'Yesterday',
        'period.week': 'This week',
        'period.month': 'This month',
        'period.year': 'This year',
        'period.custom': 'Custom range',
        'period.apply': 'Apply',
        'period.pickStart': 'Choose a start date',
        'period.pickEnd': 'Choose an end date',
        'filter.type': 'Type',
        'filter.allTypes': 'All types',
        'filter.allCategories': 'All categories',
        'common.searchList': 'Search...',
        'common.noResults': 'No results',
        'filter.clear': 'Clear filters',
        'filter.noSubCategory': 'No sub-category',
        'summary.title': 'Summary',
        'summary.totalIncome': 'Total income',
        'summary.totalExpense': 'Total expense',
        'summary.count': 'Transactions',
        'summary.average': 'Average',
        'summary.largest': 'Largest',
        'files.label': 'Files',
        'files.add': 'Add receipts or files',
        'files.hint': 'JPEG, PNG, WebP or PDF, up to 10 MB each',
        'files.notAllowed': 'Some files were skipped. Use JPEG, PNG, WebP or PDF up to 10 MB.',
        'files.tooMany': 'You can attach up to 10 files.',
        'files.remove': 'Remove',
        'files.count': 'files attached',
        'transactions.detailsTitle': 'Transaction details',
        'transactions.back': 'Back to Insights',
        'transactions.notFound': 'Transaction not found',
        'transactions.notFoundHint': 'It may have been deleted.',
        'transactions.addedOn': 'Added',
        'transactions.updatedOn': 'Last updated',
        'files.none': 'No files attached',
        'files.opensInNewTab': '(opens in a new tab)',
        'profile.edit': 'Edit profile',
        'profile.name': 'Name',
        'profile.email': 'Email',
        'profile.emailHint': 'Your email is used to sign in and cannot be changed here.',
        'profile.changePhoto': 'Change photo',
        'profile.removePhoto': 'Remove photo',
        'profile.photoError': 'Use a JPEG, PNG or WebP image up to 10 MB.',
        'dashboard.allTime': 'All time',
        'dashboard.vsLastMonth': 'vs last month',
        'dashboard.noComparison': 'No data last month',
        'dashboard.hideBalance': 'Hide balance',
        'dashboard.showBalance': 'Show balance',
        'dashboard.cashflow': 'Cash flow',
        'dashboard.net': 'Net',
        'dashboard.last7days': '7 days',
        'dashboard.spendByCategory': 'Spending by category',
        'dashboard.incomeByCategory': 'Income by category',
        'dashboard.noIncome': 'No income this month',
        'dashboard.noSpending': 'No spending this month',
        'dashboard.other': 'Other',
    },
    km: {
        // App
        'app.name': 'I-Tracker',

        // Navigation
        'nav.home': 'ទំព័រដើម',
        'nav.insights': 'ការវិភាគ',
        'nav.report': 'របាយការណ៍',
        'report.title': 'របាយការណ៍',
        'report.pdf': 'រក្សាទុក PDF',
        'report.csv': 'Excel (CSV)',
        'report.exportHint': 'សម្រាប់ PDF សូមជ្រើស “Save as PDF” ក្នុងផ្ទាំងដែលបើកឡើង។',
        'report.month': 'ខែ',
        'report.year': 'ឆ្នាំ',
        'report.custom': 'កាលបរិច្ឆេទ',
        'report.previous': 'មុន',
        'report.next': 'បន្ទាប់',
        'report.left': 'ប្រាក់នៅសល់',
        'report.versus': 'ធៀបនឹង',
        'report.allTransactions': 'ប្រតិបត្តិការទាំងអស់',
        'report.details': 'ព័ត៌មានលម្អិត',
        'report.createdOn': 'បង្កើតនៅ',
        'report.empty': 'គ្មានប្រតិបត្តិការក្នុងរយៈពេលនេះទេ',
        'report.emptyHint': 'សូមជ្រើសរើសខែ ឆ្នាំ ឬកាលបរិច្ឆេទផ្សេង។',
        'nav.categories': 'ប្រភេទ',
        'nav.profile': 'គណនី',

        // Dashboard
        'dashboard.title': 'ផ្ទាំងគ្រប់គ្រង',
        'dashboard.welcome': 'សូមស្វាគមន៍មកវិញ,',
        'dashboard.totalBalance': 'សមតុល្យ',
        'dashboard.income': 'ចំណូល',
        'dashboard.expense': 'ចំណាយ',
        'dashboard.profit': 'ប្រាក់ចំណេញ',
        'dashboard.thisMonth': 'ខែនេះ',
        'dashboard.spending': 'ការចំណាយ',
        'dashboard.recentTransactions': 'ប្រតិបត្តិការថ្មីៗ',
        'dashboard.seeAll': 'មើលទាំងអស់',
        'dashboard.noTransactions': 'មិនទាន់មានប្រតិបត្តិការ',
        'dashboard.addFirst': 'បន្ថែមប្រតិបត្តិការដំបូងរបស់អ្នក',

        // Transactions
        'transactions.title': 'ការវិភាគ',
        'transactions.search': 'ស្វែងរកប្រតិបត្តិការ...',
        'transactions.addTransaction': 'បន្ថែមប្រតិបត្តិការ',
        'transactions.noTransactions': 'រកមិនឃើញប្រតិបត្តិការ',
        'transactions.tryAdjusting': 'សូមកែសម្រួលតម្រង ឬបន្ថែមថ្មី។',
        'transactions.income': 'ចំណូល',
        'transactions.expense': 'ចំណាយ',
        'transactions.amount': 'ចំនួនទឹកប្រាក់',
        'transactions.category': 'ប្រភេទ',
        'transactions.date': 'កាលបរិច្ឆេទ',
        'transactions.note': 'កំណត់ចំណាំ',
        'transactions.noteOptional': 'កំណត់ចំណាំ (ជាជម្រើស)',
        'transactions.details': 'ព័ត៌មានលម្អិត...',
        'transactions.selectCategory': 'ជ្រើសរើសប្រភេទ',
        'transactions.subCategory': 'ប្រភេទរង',
        'transactions.selectSubCategory': 'ជ្រើសរើសប្រភេទរង',
        'transactions.none': 'គ្មាន',
        'transactions.newTransaction': 'ប្រតិបត្តិការថ្មី',
        'transactions.editTransaction': 'កែប្រតិបត្តិការ',
        'transactions.deleteTransaction': 'លុបប្រតិបត្តិការ',
        'transactions.deleteConfirm': 'តើអ្នកពិតជាចង់លុបប្រតិបត្តិការនេះមែនទេ? សកម្មភាពនេះមិនអាចត្រឡប់វិញបានទេ។',
        'transactions.saving': 'កំពុងរក្សាទុក...',
        'transactions.save': 'រក្សាទុកប្រតិបត្តិការ',

        // Categories
        'categories.title': 'ប្រភេទ',
        'categories.search': 'ស្វែងរកប្រភេទ',
        'categories.expense': 'ប្រភេទចំណាយ',
        'categories.income': 'ប្រភេទចំណូល',
        'categories.noCategories': 'រកមិនឃើញប្រភេទ',
        'categories.add': 'បន្ថែម',
        'categories.newCategory': 'ប្រភេទថ្មី',
        'categories.editCategory': 'កែប្រភេទ',
        'categories.deleteCategory': 'លុបប្រភេទ?',
        'categories.deleteConfirm': 'ប្រតិបត្តិការដែលពាក់ព័ន្ធនឹងប្រភេទនេះអាចនឹងបាត់បង់ស្លាក។',
        'categories.name': 'ឈ្មោះ',
        'categories.namePlaceholder': 'ឧ. គ្រឿងទេស',
        'categories.parentCategory': 'ប្រភេទមេ (ជាជម្រើស)',
        'categories.selectParent': 'ជ្រើសរើសប្រភេទមេ...',
        'categories.parentHint': 'ជ្រើសរើសប្រភេទមេដើម្បីធ្វើឱ្យនេះជាប្រភេទរង។',
        'categories.noneTopLevel': 'គ្មាន (កម្រិតកំពូល)',

        // Profile
        'profile.title': 'គណនី',
        'profile.appearance': 'រូបរាង',
        'profile.darkMode': 'ផ្ទៃងងឹត',
        'profile.language': 'ភាសា',
        'profile.categories': 'ប្រភេទ',
        'profile.logout': 'ចាកចេញ',
        'profile.preferences': 'ការកំណត់',
        'profile.account': 'គណនី',
        'categories.oneSub': 'ប្រភេទរង',
        'categories.manySubs': 'ប្រភេទរង',
        'categories.emptyHint': 'បន្ថែមប្រភេទ ដើម្បីរៀបចំប្រាក់របស់អ្នក',
        'profile.shortcuts': 'ទិន្នន័យរបស់អ្នក',
        'profile.help': 'ជំនួយ',
        'profile.categoriesHint': 'បន្ថែម ប្តូរឈ្មោះ ឬលុបប្រភេទ',
        'profile.reportHint': 'មើលរបាយការណ៍ ឬរក្សាទុកជា PDF ឬ Excel',
        'profile.clearCache': 'សម្អាតឃ្លាំងសម្ងាត់ (Cache)',
        'profile.clearCacheHint': 'ជួយពេលទិន្នន័យ ឬរូបភាពចាស់។ អ្នកនៅតែចូលគណនីដដែល។',
        'profile.clearing': 'កំពុងសម្អាត...',
        'profile.cacheCleared': 'បានសម្អាតរួចរាល់។ អ្នកកំពុងមើលទិន្នន័យថ្មីបំផុត។',
        'profile.clearCacheError': 'មិនអាចសម្អាតបានទេ។ សូមពិនិត្យអ៊ីនធឺណិត រួចព្យាយាមម្តងទៀត។',
        'profile.logoutConfirm': 'អ្នកត្រូវចូលគណនីម្តងទៀត ដើម្បីមើលទិន្នន័យរបស់អ្នក។',
        'profile.loggingOut': 'កំពុងចាកចេញ...',

        // Common
        'common.save': 'រក្សាទុក',
        'common.cancel': 'បោះបង់',
        'common.delete': 'លុប',
        'common.edit': 'កែសម្រួល',
        'common.add': 'បន្ថែម',
        'common.loading': 'កំពុងផ្ទុក...',
        'common.deleting': 'កំពុងលុប...',
        'common.error': 'កំហុស',
        'common.success': 'ជោគជ័យ',
        'common.confirm': 'បញ្ជាក់',
        'common.uncategorized': 'គ្មានប្រភេទ',

        // FAB
        'fab.addExpense': 'បន្ថែមចំណាយ',
        'fab.addIncome': 'បន្ថែមចំណូល',

        // Chart
        'chart.noData': 'គ្មានប្រតិបត្តិការក្នុងរយៈពេលនេះ',

        // Shared UI, filters, files, profile, dashboard
        'common.close': 'បិទ',
        'common.retry': 'ព្យាយាមម្តងទៀត',
        'common.loadError': 'មិនអាចផ្ទុកទិន្នន័យបានទេ។ សូមពិនិត្យអ៊ីនធឺណិត រួចព្យាយាមម្តងទៀត។',
        'common.saveError': 'មិនអាចរក្សាទុកបានទេ។ សូមព្យាយាមម្តងទៀត។',
        'common.deleteError': 'មិនអាចលុបបានទេ។ សូមព្យាយាមម្តងទៀត។',
        'calendar.previousMonth': 'ខែមុន',
        'calendar.nextMonth': 'ខែបន្ទាប់',
        'period.label': 'រយៈពេល',
        'period.all': 'គ្រប់ពេល',
        'period.today': 'ថ្ងៃនេះ',
        'period.yesterday': 'ម្សិលមិញ',
        'period.week': 'សប្តាហ៍នេះ',
        'period.month': 'ខែនេះ',
        'period.year': 'ឆ្នាំនេះ',
        'period.custom': 'ជ្រើសរើសកាលបរិច្ឆេទ',
        'period.apply': 'អនុវត្ត',
        'period.pickStart': 'ជ្រើសរើសថ្ងៃចាប់ផ្តើម',
        'period.pickEnd': 'ជ្រើសរើសថ្ងៃបញ្ចប់',
        'filter.type': 'ប្រភេទប្រតិបត្តិការ',
        'filter.allTypes': 'ទាំងអស់',
        'filter.allCategories': 'គ្រប់ប្រភេទ',
        'common.searchList': 'ស្វែងរក...',
        'common.noResults': 'រកមិនឃើញ',
        'filter.clear': 'សម្អាតតម្រង',
        'filter.noSubCategory': 'គ្មានប្រភេទរង',
        'summary.title': 'សង្ខេប',
        'summary.totalIncome': 'ចំណូលសរុប',
        'summary.totalExpense': 'ចំណាយសរុប',
        'summary.count': 'ប្រតិបត្តិការ',
        'summary.average': 'មធ្យម',
        'summary.largest': 'ធំបំផុត',
        'files.label': 'ឯកសារ',
        'files.add': 'បន្ថែមវិក្កយបត្រ ឬឯកសារ',
        'files.hint': 'JPEG, PNG, WebP ឬ PDF មិនលើស 10 MB ក្នុងមួយឯកសារ',
        'files.notAllowed': 'ឯកសារខ្លះមិនត្រូវបានបន្ថែមទេ។ សូមប្រើ JPEG, PNG, WebP ឬ PDF មិនលើស 10 MB។',
        'files.tooMany': 'អ្នកអាចភ្ជាប់ឯកសារបានច្រើនបំផុត 10។',
        'files.remove': 'ដកចេញ',
        'files.count': 'ឯកសារភ្ជាប់',
        'transactions.detailsTitle': 'ព័ត៌មានលម្អិតប្រតិបត្តិការ',
        'transactions.back': 'ត្រឡប់ទៅការវិភាគ',
        'transactions.notFound': 'រកមិនឃើញប្រតិបត្តិការនេះទេ',
        'transactions.notFoundHint': 'វាប្រហែលជាត្រូវបានលុបរួចហើយ។',
        'transactions.addedOn': 'បានបន្ថែម',
        'transactions.updatedOn': 'កែប្រែចុងក្រោយ',
        'files.none': 'គ្មានឯកសារភ្ជាប់ទេ',
        'files.opensInNewTab': '(បើកក្នុងផ្ទាំងថ្មី)',
        'profile.edit': 'កែប្រែគណនី',
        'profile.name': 'ឈ្មោះ',
        'profile.email': 'អ៊ីមែល',
        'profile.emailHint': 'អ៊ីមែលប្រើសម្រាប់ចូលគណនី ហើយមិនអាចប្តូរនៅទីនេះបានទេ។',
        'profile.changePhoto': 'ប្តូររូបថត',
        'profile.removePhoto': 'ដករូបថតចេញ',
        'profile.photoError': 'សូមប្រើរូបភាព JPEG, PNG ឬ WebP មិនលើស 10 MB។',
        'dashboard.allTime': 'គ្រប់ពេល',
        'dashboard.vsLastMonth': 'ធៀបនឹងខែមុន',
        'dashboard.noComparison': 'គ្មានទិន្នន័យខែមុន',
        'dashboard.hideBalance': 'លាក់សមតុល្យ',
        'dashboard.showBalance': 'បង្ហាញសមតុល្យ',
        'dashboard.cashflow': 'លំហូរសាច់ប្រាក់',
        'dashboard.net': 'សល់សុទ្ធ',
        'dashboard.last7days': '៧ ថ្ងៃ',
        'dashboard.spendByCategory': 'ចំណាយតាមប្រភេទ',
        'dashboard.incomeByCategory': 'ចំណូលតាមប្រភេទ',
        'dashboard.noIncome': 'គ្មានចំណូលក្នុងខែនេះ',
        'dashboard.noSpending': 'គ្មានចំណាយក្នុងខែនេះ',
        'dashboard.other': 'ផ្សេងៗ',
    },
};

const LanguageContext = createContext<LanguageContextType | undefined>(undefined);

export function LanguageProvider({ children }: { children: React.ReactNode }) {
    const [language, setLanguageState] = useState<Language>('en');
    const [mounted, setMounted] = useState(false);

    useEffect(() => {
        setMounted(true);
        // Get language from localStorage or browser
        const stored = localStorage.getItem('language') as Language | null;
        if (stored && (stored === 'en' || stored === 'km')) {
            setLanguageState(stored);
        } else {
            // Check browser language
            const browserLang = navigator.language.toLowerCase();
            if (browserLang.startsWith('km')) {
                setLanguageState('km');
            }
        }
    }, []);

    useEffect(() => {
        document.documentElement.lang = language;
    }, [language]);

    const setLanguage = (lang: Language) => {
        setLanguageState(lang);
        localStorage.setItem('language', lang);
    };

    const t = (key: string): string => {
        return translations[language][key] || key;
    };

    if (!mounted) {
        return (
            <LanguageContext.Provider value={{ language: 'en', locale: 'en-US', setLanguage, t }}>
                {children}
            </LanguageContext.Provider>
        );
    }

    return (
        <LanguageContext.Provider value={{ language, locale: language === 'km' ? 'km-KH' : 'en-US', setLanguage, t }}>
            {children}
        </LanguageContext.Provider>
    );
}

export function useLanguage() {
    const context = useContext(LanguageContext);
    if (context === undefined) {
        throw new Error('useLanguage must be used within a LanguageProvider');
    }
    return context;
}
