import { useEffect, useMemo, useState, type ChangeEvent, type FormEvent } from 'react';
import { QueryClient, QueryClientProvider, useQueryClient } from '@tanstack/react-query';
import { Link, Route, Switch, useLocation, useParams, Router as WouterRouter } from 'wouter';
import {
  ArrowDownRight, ArrowRight, ArrowUpRight, BookOpen, Check, ChevronRight, CircleHelp,
  Clipboard, Compass, Crown, ExternalLink, Eye, EyeOff, HeartHandshake, Image, LogIn,
  LogOut, Menu, MessageSquareText, Package, Pencil, Plus, RefreshCw, Save, Shield, ShoppingBag,
  Swords, Trash2, Users, X, Zap,
} from 'lucide-react';
import {
  setBaseUrl, useImmortalCreateShopItem, useImmortalCreateUser, useImmortalCreateWikiPage,
  useImmortalAdminListShopItems, useImmortalAdminListWiki,
  useImmortalDeleteShopItem, useImmortalDeleteSuggestion, useImmortalDeleteUser,
  useImmortalDeleteWikiPage, useImmortalGetAnalytics, useImmortalGetBotConfig,
  useImmortalGetMe, useImmortalGetSite, useImmortalListSales, useImmortalListShopItems,
  useImmortalListSuggestions, useImmortalListUsers, useImmortalListWiki, useImmortalLogin,
  useImmortalAdminUnlock,
  useImmortalLogout, useImmortalRecordSale, useImmortalRegister, useImmortalSubmitSuggestion,
  useImmortalTrackShopClick, useImmortalUpdateBotConfig, useImmortalUpdateShopItem,
  useImmortalUpdateSite, useImmortalUpdateSuggestion, useImmortalUpdateUser,
  useImmortalUpdateWikiPage, getImmortalGetSiteQueryKey, getImmortalGetMeQueryKey,
  getImmortalListWikiQueryKey, getImmortalListShopItemsQueryKey, getImmortalListSuggestionsQueryKey,
  getImmortalListUsersQueryKey, getImmortalGetAnalyticsQueryKey, getImmortalListSalesQueryKey,
  getImmortalGetBotConfigQueryKey, getImmortalAdminListWikiQueryKey,
  getImmortalAdminListShopItemsQueryKey,
} from '@workspace/api-client-react';
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import type {
  ImmortalBotConfig, ImmortalShopItem, ImmortalSiteSettings, ImmortalSuggestion,
  ImmortalUser, ImmortalWikiPage,
} from '@workspace/api-client-react';
import './index.css';

const queryClient = new QueryClient();
const base = import.meta.env.BASE_URL.replace(/\/$/, '');
setBaseUrl(base);
const defaultLogoUrl = `${base}/site-images/immortal-smp-icon-1024_1792502665493.png`;

function normalizeImageUrl(value: string | null | undefined): string {
  if (!value) return '';
  const url = value.trim();
  if (!url) return '';

  let path = url;
  try {
    const resolved = new URL(url, window.location.origin);
    if (resolved.origin !== window.location.origin) return url;
    path = resolved.pathname;
  } catch {
    return url;
  }

  const attachedAssetsMarker = '/@fs/home/runner/workspace/attached_assets/';
  const markerIndex = path.indexOf(attachedAssetsMarker);
  if (markerIndex >= 0) {
    const encodedFilename = path
      .slice(markerIndex + attachedAssetsMarker.length)
      .split('/')
      .pop();
    if (!encodedFilename) return url;

    let filename = encodedFilename;
    try {
      filename = decodeURIComponent(encodedFilename);
    } catch {
      // Keep the original filename if the URL contains malformed escaping.
    }

    if (!/\.(?:png|jpe?g|webp|gif|svg)$/i.test(filename)) return url;
    return `${base}/site-images/${encodeURIComponent(filename)}`;
  }

  const previousArtifactPrefix = '/immortal-revival/';
  if (path.startsWith(previousArtifactPrefix)) {
    return `${base}/${path.slice(previousArtifactPrefix.length)}`;
  }

  return url;
}

const fallbackSettings: ImmortalSiteSettings = {
  siteName: 'Immortal Revival', serverIp: '', serverVersion: '', discordUrl: 'https://discord.gg/EEJYKQUQ6M',
  logoUrl: defaultLogoUrl, heroImageUrl: '', fr: {
    eyebrow: 'SURVIE • COMMUNAUTÉ • AVENTURE', heroTitle: 'Un monde à faire renaître.',
    heroDescription: 'Une communauté francophone, un monde persistant, et des aventures qui s’écrivent avec vous.',
    join: 'Rejoindre Discord', discord: 'Rejoindre Discord', aboutTitle: 'Un serveur, mille histoires',
    aboutBody: 'Construisez, explorez et faites grandir un monde vivant aux côtés de joueurs qui partagent la même passion.',
    ipLabel: 'Adresse du serveur', versionLabel: 'Version', onlineLabel: 'Toujours ouvert',
    wikiTitle: 'Le guide du monde', wikiBody: 'Tout ce qu’il faut savoir pour prendre vos marques.',
    shopTitle: 'Soutenir l’aventure', shopBody: 'Des articles cosmétiques pour soutenir le serveur.',
    cardExplore: 'Explorer', cardExploreBody: 'Un monde qui continue de vivre.',
    cardTogether: 'Ensemble', cardTogetherBody: 'Construit par la communauté.',
    cardPace: 'À votre rythme', cardPaceBody: 'Jouez comme vous aimez.',
    cardSafe: 'Un monde accueillant', cardSafeBody: 'Une communauté bienveillante.',
    communityTitle: 'On vous garde une place.', communityBody: 'Présentez-vous, trouvez votre équipe et écrivez la prochaine histoire.',
    storyKicker: '01 / La communauté Immortal', communityKicker: '04 / Rejoignez-nous',
    guideKicker: '02 / Le guide du monde', storeKicker: '03 / Soutenir le serveur',
    ipNotConfigured: 'À configurer', readMore: 'Lire la suite',
    storeDescription: 'Cosmétiques et avantages pour soutenir le monde que nous construisons ensemble.',
    suggestionHeading: 'Commence ici.', suggestionIntro: 'Un monde prend forme grâce à ses joueurs. Dites-nous ce qui le rendrait encore meilleur.',
    suggestionAside: 'Chaque idée est lue par l’équipe.', suggestionCommunity: 'Discord · Minecraft · Communauté',
    loginReturnTitle: 'Bon retour.', loginReturnCopy: 'Votre monde vous attend là où vous l’avez laissé.',
    registerTitle: 'Votre prochaine histoire.', registerCopy: 'Rejoignez la communauté et laissez votre marque.',
    portalLabel: 'PORTAIL MEMBRE', usernameHelp: '2 à 24 caractères pour le pseudo.',
    memberLabel: 'Membre de la communauté', adminLabel: 'Administrateur', joinedLabel: 'Inscrit le',
    loginToProfile: 'Connectez-vous pour voir votre profil.', restricted: 'Accès réservé aux administrateurs.',
    pageNotFound: 'Page introuvable.',
  }, en: {
    eyebrow: 'SURVIVAL • COMMUNITY • ADVENTURE', heroTitle: 'A world worth reviving.',
    heroDescription: 'A welcoming community, a persistent world, and adventures shaped by you.',
    join: 'Join Discord', discord: 'Join Discord', aboutTitle: 'One server, a thousand stories',
    aboutBody: 'Build, explore, and grow a living world alongside players who share your passion.',
    ipLabel: 'Server address', versionLabel: 'Version', onlineLabel: 'Always open',
    wikiTitle: 'The field guide', wikiBody: 'Everything you need to find your footing.',
    shopTitle: 'Back the adventure', shopBody: 'Cosmetics and perks that help support the server.',
    cardExplore: 'Explore', cardExploreBody: 'A world that keeps moving.',
    cardTogether: 'Together', cardTogetherBody: 'Built by the community.',
    cardPace: 'Your pace', cardPaceBody: 'Play your own way.',
    cardSafe: 'A welcoming world', cardSafeBody: 'Good people. Good play.',
    communityTitle: 'There’s a place for you here.', communityBody: 'Meet the community, find your crew, and write what happens next.',
    storyKicker: '01 / The Immortal community', communityKicker: '04 / Join us',
    guideKicker: '02 / World guide', storeKicker: '03 / Support the server',
    ipNotConfigured: 'Not configured', readMore: 'Read more',
    storeDescription: 'Cosmetics and perks to support the world we’re building together.',
    suggestionHeading: 'Start here.', suggestionIntro: 'A good world is shaped by its players. Tell us what would make yours better.',
    suggestionAside: 'Every idea gets read by the team.', suggestionCommunity: 'Discord · Minecraft · Community',
    loginReturnTitle: 'Welcome back.', loginReturnCopy: 'Your world is waiting where you left it.',
    registerTitle: 'Your next chapter.', registerCopy: 'Join the community and make your mark on the world.',
    portalLabel: 'MEMBER PORTAL', usernameHelp: '2–24 characters for your username.',
    memberLabel: 'Community member', adminLabel: 'Administrator', joinedLabel: 'Joined',
    loginToProfile: 'Sign in to see your member profile.', restricted: 'Administrator access is required.',
    pageNotFound: 'Page not found.',
  },
};
type Language = 'fr' | 'en';
type AdminTab = 'overview' | 'site' | 'wiki' | 'shop' | 'suggestions' | 'accounts' | 'sales' | 'bot';
const words = {
  fr: { home:'Informations', shop:'Boutique', wiki:'Wiki', suggest:'Suggestion', login:'Connexion', register:'Créer un compte', profile:'Mon profil', admin:'Administration', adminPanel:'Panel admin', copy:'Copier', copied:'Copié', online:'Serveur en ligne', loading:'Chargement…', retry:'Réessayer', empty:'Il n’y a rien pour l’instant.', learn:'Découvrir', viewAll:'Tout explorer', latest:'À la une', by:'par Immortal Revival', send:'Envoyer la suggestion', title:'Titre', description:'Description', utility:'Pourquoi cette idée aiderait-elle ?', contact:'Pseudo Discord et Minecraft', password:'Mot de passe', username:'Pseudo', minPass:'4 caractères minimum', logout:'Déconnexion', firstAdmin:'Les comptes créés ici sont des comptes membres. Le panel admin est protégé par son code d’accès.', save:'Enregistrer', edit:'Modifier', delete:'Supprimer', cancel:'Annuler', published:'Publié', hidden:'Masqué', items:'Articles', pending:'À examiner', site:'Site', wikiAdmin:'Wiki', shopAdmin:'Boutique', suggestions:'Suggestions', accounts:'Comptes', sales:'Ventes confirmées', bot:'Bot Discord', overview:'Vue d’ensemble', confirmed:'Achat confirmé hors site', clicks:'Clics sortants', recordedSales:'Ventes enregistrées', revenue:'Revenu enregistré', dashboard:'Tableau de bord', external:'Lien externe', add:'Ajouter', noRecords:'Aucun résultat.', view:'Consulter', status:'Statut', accept:'Accepter', reviewing:'En cours', decline:'Refuser', manualNote:'Ajoutez uniquement un achat confirmé effectué en externe. Les clics vers la boutique ne sont pas des ventes.', botNote:'Configuration de référence uniquement. Cette interface ne se connecte pas à l’API Discord et ne pilote pas le bot.', language:'Langue', french:'Français', english:'English', ideaHeading:'Commencez ici.', ideaIntro:'Un monde prend forme grâce à ses joueurs. Dites-nous ce qui le rendrait encore meilleur.', ideaAside:'Chaque idée est lue par l’équipe.', ideaCommunity:'Discord · Minecraft · Communauté', readMore:'Lire la suite', storeDescription:'Cosmétiques et avantages pour soutenir le monde que nous construisons ensemble.', ipNotConfigured:'À configurer', portalLabel:'PORTAIL MEMBRE', loginReturnTitle:'Bon retour.', loginReturnCopy:'Votre monde vous attend là où vous l’avez laissé.', registerTitle:'Votre prochaine histoire.', registerCopy:'Rejoignez la communauté et laissez votre marque.', usernameHelp:'2 à 24 caractères pour le pseudo.', memberLabel:'Membre de la communauté', adminLabel:'Administrateur', joinedLabel:'Inscrit le', loginToProfile:'Connectez-vous pour voir votre profil.', restricted:'Accès réservé aux administrateurs.'
  },
  en: { home:'Information', shop:'Store', wiki:'Wiki', suggest:'Suggestion', login:'Sign in', register:'Create account', profile:'My profile', admin:'Administration', adminPanel:'Admin panel', copy:'Copy', copied:'Copied', online:'Server online', loading:'Loading…', retry:'Try again', empty:'There’s nothing here for now.', learn:'Explore', viewAll:'Explore all', latest:'Featured', by:'by Immortal Revival', send:'Send suggestion', title:'Title', description:'Description', utility:'How would this idea help?', contact:'Discord and Minecraft username', password:'Password', username:'Username', minPass:'At least 4 characters', logout:'Sign out', firstAdmin:'Accounts created here are member accounts. The admin panel is protected by its access code.', save:'Save changes', edit:'Edit', delete:'Delete', cancel:'Cancel', published:'Published', hidden:'Hidden', items:'Items', pending:'To review', site:'Site', wikiAdmin:'Wiki', shopAdmin:'Store', suggestions:'Suggestions', accounts:'Accounts', sales:'Confirmed sales', bot:'Discord bot', overview:'Overview', confirmed:'Confirmed external purchase', clicks:'Outbound clicks', recordedSales:'Recorded sales', revenue:'Recorded revenue', dashboard:'Dashboard', external:'External link', add:'Add', noRecords:'No results.', view:'Open', status:'Status', accept:'Accept', reviewing:'Reviewing', decline:'Decline', manualNote:'Only add a confirmed purchase made externally. Outbound store clicks are not sales.', botNote:'Reference configuration only. This interface does not connect to or control the Discord bot API.', language:'Language', french:'Français', english:'English', ideaHeading:'Start here.', ideaIntro:'A good world is shaped by its players. Tell us what would make yours better.', ideaAside:'Every idea gets read by the team.', ideaCommunity:'Discord · Minecraft · Community', readMore:'Read more', storeDescription:'Cosmetics and perks to support the world we’re building together.', ipNotConfigured:'Not configured', portalLabel:'MEMBER PORTAL', loginReturnTitle:'Welcome back.', loginReturnCopy:'Your world is waiting where you left it.', registerTitle:'Your next chapter.', registerCopy:'Join the community and make your mark.', usernameHelp:'2–24 characters for your username.', memberLabel:'Community member', adminLabel:'Administrator', joinedLabel:'Joined', loginToProfile:'Sign in to see your member profile.', restricted:'Administrator access is required.'
  }
};

const extraWords: Record<Language, Record<string, string>> = {
  fr: {
    discordLabel: 'Discord',
    heroFooter: 'SURVIVRE · CONSTRUIRE · APPARTENIR',
    wikiKicker: 'IMMORTAL / GUIDE DU MONDE',
    storeKicker: 'IMMORTAL / BOUTIQUE',
    suggestionKicker: 'IMMORTAL / IDÉES',
    fieldNote: 'GUIDE DU MONDE',
    shopDisclaimer: 'Un clic externe ne constitue pas un achat.',
    suggestionSuccess: 'Suggestion envoyée, merci !',
    suggestionError: 'Envoi impossible. Réessayez.',
    usernamePlaceholder: '2 à 24 caractères',
    contactPlaceholder: 'ex. Alex#0001 / AlexCraft',
    newMemberPrompt: 'Nouveau sur Immortal Revival ?',
    existingMemberPrompt: 'Déjà membre ?',
  },
  en: {
    discordLabel: 'Discord',
    heroFooter: 'SURVIVE · BUILD · BELONG',
    wikiKicker: 'IMMORTAL / WORLD GUIDE',
    storeKicker: 'IMMORTAL / STORE',
    suggestionKicker: 'IMMORTAL / IDEAS',
    fieldNote: 'WORLD GUIDE',
    shopDisclaimer: 'An outbound click is not a purchase.',
    suggestionSuccess: 'Suggestion sent, thank you!',
    suggestionError: 'Could not send. Please try again.',
    usernamePlaceholder: '2–24 characters',
    contactPlaceholder: 'e.g. Alex#0001 / AlexCraft',
    newMemberPrompt: 'New to Immortal Revival?',
    existingMemberPrompt: 'Already a member?',
  },
};
type UiText = typeof words.fr & Record<string, string>;

function LanguageFlag({ lang }: { lang: Language }) {
  if (lang === 'fr') return <svg viewBox="0 0 36 24" aria-hidden="true" className="h-4 w-6 overflow-hidden rounded-[3px] shadow-sm"><rect width="12" height="24" fill="#183A8F"/><rect x="12" width="12" height="24" fill="#fff"/><rect x="24" width="12" height="24" fill="#E43D43"/></svg>;
  return <svg viewBox="0 0 60 30" aria-hidden="true" className="h-4 w-6 overflow-hidden rounded-[3px] shadow-sm"><rect width="60" height="30" fill="#173778"/><path d="M0 0 60 30M60 0 0 30" stroke="#fff" strokeWidth="8"/><path d="M0 0 60 30M60 0 0 30" stroke="#C8102E" strokeWidth="3.5"/><path d="M30 0v30M0 15h60" stroke="#fff" strokeWidth="12"/><path d="M30 0v30M0 15h60" stroke="#C8102E" strokeWidth="6"/></svg>;
}

function AppInner() {
  const [lang, setLang] = useState<Language>(() => localStorage.getItem('immortal-language') === 'en' ? 'en' : 'fr');
  const [path, setPath] = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);
  const [notice, setNotice] = useState('');
  const [copied, setCopied] = useState(false);
  const [adminTab, setAdminTab] = useState<AdminTab>('overview');
  const [editWiki, setEditWiki] = useState<ImmortalWikiPage | null>(null);
  const [editItem, setEditItem] = useState<ImmortalShopItem | null>(null);
  const [showPass, setShowPass] = useState(false);
  const qc = useQueryClient();
  const onAdmin = path === '/admin';
  const meQ = useImmortalGetMe({ query: { queryKey: getImmortalGetMeQueryKey(), retry: false } });
  const siteQ = useImmortalGetSite({ query: { queryKey: getImmortalGetSiteQueryKey() } });
  const wikiQ = useImmortalListWiki({ query: { queryKey: getImmortalListWikiQueryKey() } });
  const shopQ = useImmortalListShopItems({ query: { queryKey: getImmortalListShopItemsQueryKey() } });
  const adminWikiQ = useImmortalAdminListWiki({ query: { queryKey: getImmortalAdminListWikiQueryKey(), enabled: onAdmin && !!meQ.data?.isAdmin } });
  const adminShopQ = useImmortalAdminListShopItems({ query: { queryKey: getImmortalAdminListShopItemsQueryKey(), enabled: onAdmin && !!meQ.data?.isAdmin } });
  const suggestionsQ = useImmortalListSuggestions({ query: { queryKey: getImmortalListSuggestionsQueryKey(), enabled: onAdmin && !!meQ.data?.isAdmin } });
  const usersQ = useImmortalListUsers({ query: { queryKey: getImmortalListUsersQueryKey(), enabled: onAdmin && !!meQ.data?.isAdmin } });
  const analyticsQ = useImmortalGetAnalytics({ query: { queryKey: getImmortalGetAnalyticsQueryKey(), enabled: onAdmin && !!meQ.data?.isAdmin } });
  const salesQ = useImmortalListSales({ query: { queryKey: getImmortalListSalesQueryKey(), enabled: onAdmin && !!meQ.data?.isAdmin } });
  const botQ = useImmortalGetBotConfig({ query: { queryKey: getImmortalGetBotConfigQueryKey(), enabled: onAdmin && !!meQ.data?.isAdmin } });
  const register = useImmortalRegister(); const login = useImmortalLogin(); const logout = useImmortalLogout();
  const updateSite = useImmortalUpdateSite(); const createWiki = useImmortalCreateWikiPage(); const updateWiki = useImmortalUpdateWikiPage(); const deleteWiki = useImmortalDeleteWikiPage();
  const trackClick = useImmortalTrackShopClick(); const createItem = useImmortalCreateShopItem(); const updateItem = useImmortalUpdateShopItem(); const deleteItem = useImmortalDeleteShopItem();
  const submitSuggestion = useImmortalSubmitSuggestion(); const updateSuggestion = useImmortalUpdateSuggestion(); const deleteSuggestion = useImmortalDeleteSuggestion();
  const createUser = useImmortalCreateUser(); const updateUser = useImmortalUpdateUser(); const deleteUser = useImmortalDeleteUser();
  const recordSale = useImmortalRecordSale(); const updateBot = useImmortalUpdateBotConfig();
  const site = useMemo<ImmortalSiteSettings>(() => {
    const merged: ImmortalSiteSettings = siteQ.data ? {
      ...fallbackSettings,
      ...siteQ.data,
      fr: { ...words.fr, ...extraWords.fr, ...fallbackSettings.fr, ...siteQ.data.fr },
      en: { ...words.en, ...extraWords.en, ...fallbackSettings.en, ...siteQ.data.en },
    } : {
      ...fallbackSettings,
      fr: { ...words.fr, ...extraWords.fr, ...fallbackSettings.fr },
      en: { ...words.en, ...extraWords.en, ...fallbackSettings.en },
    };
    return {
      ...merged,
      logoUrl: normalizeImageUrl(merged.logoUrl) || defaultLogoUrl,
      heroImageUrl: normalizeImageUrl(merged.heroImageUrl),
    };
  }, [siteQ.data]);
  const tx = site[lang] as UiText;
  const wiki = useMemo(() => (wikiQ.data ?? []).map((page) => ({
    ...page,
    imageUrl: normalizeImageUrl(page.imageUrl),
  })), [wikiQ.data]);
  const items = useMemo(() => (shopQ.data ?? [])
    .map((item) => ({ ...item, imageUrl: normalizeImageUrl(item.imageUrl) }))
    .filter((item) => item.visible || !!meQ.data?.isAdmin), [shopQ.data, meQ.data?.isAdmin]);
  const adminWiki = useMemo(() => (adminWikiQ.data ?? []).map((page) => ({
    ...page,
    imageUrl: normalizeImageUrl(page.imageUrl),
  })), [adminWikiQ.data]);
  const adminItems = useMemo(() => (adminShopQ.data ?? []).map((item) => ({
    ...item,
    imageUrl: normalizeImageUrl(item.imageUrl),
  })), [adminShopQ.data]);
  const t = site[lang] ?? fallbackSettings[lang];
  useEffect(() => { localStorage.setItem('immortal-language', lang); }, [lang]);
  const refresh = (keys: unknown[]) => keys.forEach((queryKey) => qc.invalidateQueries({ queryKey: queryKey as never }));
  const refreshed = () => refresh([getImmortalGetSiteQueryKey(), getImmortalGetMeQueryKey(), getImmortalListWikiQueryKey(), getImmortalAdminListWikiQueryKey(), getImmortalListShopItemsQueryKey(), getImmortalAdminListShopItemsQueryKey(), getImmortalListSuggestionsQueryKey(), getImmortalListUsersQueryKey(), getImmortalGetAnalyticsQueryKey(), getImmortalListSalesQueryKey(), getImmortalGetBotConfigQueryKey()]);
  const showNotice = (text: string) => { setNotice(text); window.setTimeout(() => setNotice(''), 3500); };
  const copyIp = async () => { try { await navigator.clipboard.writeText(site.serverIp); setCopied(true); window.setTimeout(() => setCopied(false), 1500); } catch { showNotice(lang === 'fr' ? 'Copie indisponible — sélectionnez l’adresse.' : 'Clipboard unavailable — select the address.'); } };
  const navs = [['/',tx.home],['/boutique',tx.shop],['/wiki',tx.wiki],['/suggestion',tx.suggest]] as const;
  const active = (href: string) => href === '/' ? path === '/' : path.startsWith(href);
  const action = (work: () => void) => { try { work(); } catch { showNotice(lang === 'fr' ? 'Une erreur est survenue.' : 'Something went wrong.'); } };

  return <div className="min-h-[100dvh] pixel-grid">
    <header className="sticky top-0 z-40 border-b border-[hsl(var(--border))] bg-[hsl(var(--background)/.93)] backdrop-blur-xl">
      <div className="mx-auto flex max-w-[1320px] items-center justify-between gap-4 px-4 py-3 sm:px-7">
        <Link href="/" className="flex min-w-0 items-center gap-3 rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary" data-testid="link-brand">
          <img src={site.logoUrl || defaultLogoUrl} className="h-11 w-11 rounded-xl border border-border object-cover shadow-sm" alt={`${site.siteName} logo`} />
          <span className="display truncate text-[19px] font-bold leading-tight">{site.siteName}</span>
        </Link>
        <nav className="hidden items-center gap-1 lg:flex" aria-label="Navigation principale">
          {navs.map(([href,label]) => <Link key={href} href={href} data-testid={`link-nav-${href.replace('/','') || 'home'}`} className={`rounded-full px-4 py-2 text-sm font-semibold transition-colors ${active(href) ? 'bg-foreground text-background' : 'text-muted-foreground hover:bg-muted hover:text-foreground'}`}>{label}</Link>)}
        </nav>
        <div className="hidden items-center gap-2 md:flex">
          <button onClick={() => setLang(lang === 'fr' ? 'en' : 'fr')} className="inline-flex items-center gap-2 rounded-full border border-border px-3 py-2 text-xs font-bold hover:bg-muted" aria-label={lang === 'fr' ? 'Switch to English' : 'Passer en français'} title={tx.language} data-testid="button-language"><LanguageFlag lang={lang}/>{lang.toUpperCase()}</button>
          <Link href="/admin" className="inline-flex items-center gap-1.5 rounded-full border border-border px-3 py-2 text-xs font-bold text-primary hover:bg-primary/10" data-testid="link-admin"><Shield size={14}/>{tx.adminPanel}</Link>
          <Link href={meQ.data ? (meQ.data.id === -1 ? '/admin' : '/profil') : '/connexion'} className="inline-flex items-center gap-2 rounded-full bg-primary px-4 py-2.5 text-sm font-bold text-primary-foreground shadow-sm transition-transform hover:-translate-y-0.5" data-testid="link-account">{meQ.data ? (meQ.data.id === -1 ? <Shield size={15}/> : <Users size={15}/>) : <LogIn size={15}/>}<span>{meQ.data ? (meQ.data.id === -1 ? tx.adminPanel : tx.profile) : tx.login}</span></Link>
        </div>
        <button onClick={() => setMenuOpen(!menuOpen)} className="grid h-10 w-10 place-items-center rounded-full border border-border lg:hidden" aria-label="Ouvrir le menu" aria-expanded={menuOpen} data-testid="button-menu">{menuOpen ? <X size={18}/> : <Menu size={18}/>}</button>
      </div>
        {menuOpen && <div className="border-t border-border bg-background px-4 py-4 lg:hidden page-in"><div className="mx-auto grid max-w-4xl gap-2">{navs.map(([href,label])=><Link onClick={()=>setMenuOpen(false)} key={href} href={href} className="rounded-xl px-4 py-3 font-semibold hover:bg-muted">{label}</Link>)}<Link href="/admin" onClick={()=>setMenuOpen(false)} className="inline-flex items-center gap-2 rounded-xl border border-border px-4 py-3 font-semibold text-primary"><Shield size={16}/>{tx.adminPanel}</Link><div className="flex gap-2"><button onClick={()=>setLang(lang==='fr'?'en':'fr')} aria-label={lang === 'fr' ? 'Switch to English' : 'Passer en français'} className="inline-flex items-center gap-2 rounded-xl border border-border px-4 py-3"><LanguageFlag lang={lang}/>{lang.toUpperCase()} · {tx.language}</button><Link href={meQ.data?(meQ.data.id===-1?'/admin':'/profil'):'/connexion'} onClick={()=>setMenuOpen(false)} className="flex-1 rounded-xl bg-primary px-4 py-3 text-center font-bold text-primary-foreground">{meQ.data?(meQ.data.id===-1?tx.adminPanel:tx.profile):tx.login}</Link></div></div></div>}
    </header>
    {notice && <div role="status" className="fixed right-4 top-20 z-50 rounded-xl border border-border bg-card px-4 py-3 text-sm font-semibold shadow-md page-in">{notice}</div>}
    <main className="mx-auto max-w-[1320px] px-4 py-7 sm:px-7 sm:py-10">
      <Switch>
        <Route path="/"><HomePage site={site} text={t} lang={lang} tx={tx} wiki={wiki} shop={items} loading={siteQ.isLoading} error={siteQ.isError} retry={()=>siteQ.refetch()} shopLoading={shopQ.isLoading} shopError={shopQ.isError} retryShop={()=>shopQ.refetch()} copyIp={copyIp} copied={copied} onShopClick={(id)=>trackClick.mutate({id})} /></Route>
        <Route path="/boutique"><StorePage items={items} tx={tx} loading={shopQ.isLoading} error={shopQ.isError} retry={()=>shopQ.refetch()} onClick={(id)=>trackClick.mutate({id})} /></Route>
        <Route path="/wiki"><WikiPage wiki={wiki} text={t} tx={tx} lang={lang} loading={wikiQ.isLoading} error={wikiQ.isError} retry={()=>wikiQ.refetch()} /></Route>
        <Route path="/wiki/:slug"><WikiDetail wiki={wiki} text={t} tx={tx} /></Route>
        <Route path="/suggestion"><SuggestionPage tx={tx} busy={submitSuggestion.isPending} onSubmit={(data,reset)=>submitSuggestion.mutate({data},{onSuccess:()=>{reset();showNotice(tx.suggestionSuccess)},onError:()=>showNotice(tx.suggestionError)})} /></Route>
        <Route path="/connexion"><AuthPage lang={lang} siteName={site.siteName} logoUrl={site.logoUrl} mode="login" tx={tx} busy={login.isPending} showPass={showPass} togglePass={()=>setShowPass(!showPass)} onSubmit={(data)=>login.mutate({data},{onSuccess:()=>{refreshed();setPath('/profil');},onError:()=>showNotice(lang==='fr'?'Identifiants invalides ou compte indisponible.':'Invalid credentials or account unavailable.')})} /></Route>
        <Route path="/inscription"><AuthPage lang={lang} siteName={site.siteName} logoUrl={site.logoUrl} mode="register" tx={tx} busy={register.isPending} showPass={showPass} togglePass={()=>setShowPass(!showPass)} onSubmit={(data)=>register.mutate({data},{onSuccess:()=>{refreshed();setPath('/profil');},onError:()=>showNotice(lang==='fr'?'Inscription impossible. Ce nom est peut-être déjà utilisé.':'Could not register. This username may already be taken.')})} /></Route>
        <Route path="/profil"><ProfilePage user={meQ.data} loading={meQ.isLoading} lang={lang} siteName={site.siteName} tx={tx} onLogout={()=>logout.mutate(undefined,{onSuccess:()=>{refreshed();setPath('/');}})} /></Route>
        <Route path="/admin"><AdminPage user={meQ.data} loading={meQ.isLoading} tx={tx} lang={lang} site={site} wiki={adminWiki} items={adminItems} suggestions={suggestionsQ.data ?? []} users={usersQ.data ?? []} analytics={analyticsQ.data} sales={salesQ.data ?? []} bot={botQ.data} siteBusy={updateSite.isPending} onSaveSite={(data)=>updateSite.mutate({data},{onSuccess:()=>{refreshed();showNotice(lang==='fr'?'Réglages enregistrés.':'Settings saved.')},onError:()=>showNotice(lang==='fr'?'Enregistrement impossible.':'Could not save settings.')})} onSaveWiki={(data,id)=>id?updateWiki.mutate({id,data},{onSuccess:()=>{refreshed();setEditWiki(null)}}):createWiki.mutate({data},{onSuccess:()=>{refreshed();setEditWiki(null)}})} onDeleteWiki={(id)=>{if(confirm(lang==='fr'?'Supprimer cette page ?':'Delete this page?'))deleteWiki.mutate({id},{onSuccess:refreshed})}} editWiki={editWiki} setEditWiki={setEditWiki} onSaveItem={(data,id)=>id?updateItem.mutate({id,data},{onSuccess:()=>{refreshed();setEditItem(null)}}):createItem.mutate({data},{onSuccess:()=>{refreshed();setEditItem(null)}})} onDeleteItem={(id)=>{if(confirm(lang==='fr'?'Supprimer cet article ?':'Delete this item?'))deleteItem.mutate({id},{onSuccess:refreshed})}} editItem={editItem} setEditItem={setEditItem} onSuggestion={(id,status)=>updateSuggestion.mutate({id,data:{status}},{onSuccess:refreshed})} onDeleteSuggestion={(id)=>{if(confirm(lang==='fr'?'Supprimer cette suggestion ?':'Delete this suggestion?'))deleteSuggestion.mutate({id},{onSuccess:refreshed})}} onCreateUser={(data)=>createUser.mutate({data},{onSuccess:refreshed})} onUpdateUser={(id,data)=>updateUser.mutate({id,data},{onSuccess:refreshed})} onDeleteUser={(id)=>{if(confirm(lang==='fr'?'Supprimer ce compte ?':'Delete this account?'))deleteUser.mutate({id},{onSuccess:refreshed})}} onSale={(data)=>recordSale.mutate({data},{onSuccess:refreshed})} onSaveBot={(data)=>updateBot.mutate({data},{onSuccess:refreshed})} queryStates={{wiki:adminWikiQ.isLoading,shop:adminShopQ.isLoading,suggestions:suggestionsQ.isLoading,users:usersQ.isLoading,sales:salesQ.isLoading}} /></Route>
         <Route><NotFound tx={tx}/></Route>
      </Switch>
    </main>
    <footer className="border-t border-border bg-[hsl(var(--card)/.65)]"><div className="mx-auto flex max-w-[1320px] flex-col gap-4 px-4 py-7 sm:flex-row sm:items-center sm:justify-between sm:px-7"><div className="flex items-center gap-3"><img src={site.logoUrl||defaultLogoUrl} alt="" className="h-9 w-9 rounded-lg object-cover"/><span className="display font-bold">{site.siteName}</span><span className="text-xs text-muted-foreground">© {new Date().getFullYear()}</span></div><div className="flex flex-wrap items-center gap-4 text-sm text-muted-foreground"><a href={site.discordUrl||'#'} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 hover:text-primary"><HeartHandshake size={15}/>Discord<ExternalLink size={12}/></a><Link href="/wiki" className="hover:text-primary">{tx.wiki}</Link><Link href="/suggestion" className="hover:text-primary">{tx.suggest}</Link></div></div></footer>
  </div>;
}

function SectionHeading({kicker,title,copy}:{kicker:string;title:string;copy?:string}) { return <div className="mb-7 flex flex-col justify-between gap-3 sm:flex-row sm:items-end"><div><p className="mono mb-2 text-[10px] font-bold uppercase tracking-[.2em] text-primary">{kicker}</p><h2 className="display text-3xl font-bold sm:text-4xl">{title}</h2></div>{copy&&<p className="max-w-md text-sm leading-6 text-muted-foreground">{copy}</p>}</div>; }
function State({loading,error,retry,tx}:{loading:boolean;error:boolean;retry:()=>void;tx:typeof words.fr}) { if(loading)return <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3" aria-label={tx.loading}>{[0,1,2].map(i=><div key={i} className="h-52 animate-pulse rounded-2xl bg-muted/80"/>)}</div>; if(error)return <div className="rounded-2xl border border-destructive/30 bg-destructive/5 p-6 text-sm"><p className="mb-3 font-semibold">{tx.retry}</p><button onClick={retry} className="inline-flex items-center gap-2 rounded-full bg-foreground px-4 py-2 text-background"><RefreshCw size={15}/>{tx.retry}</button></div>; return null; }
function HomePage({site,text,lang,tx,wiki,shop,loading,error,retry,shopLoading,shopError,retryShop,copyIp,copied,onShopClick}:{site:ImmortalSiteSettings;text:Record<string,string>;lang:Language;tx:typeof words.fr;wiki:ImmortalWikiPage[];shop:ImmortalShopItem[];loading:boolean;error:boolean;retry:()=>void;shopLoading:boolean;shopError:boolean;retryShop:()=>void;copyIp:()=>void;copied:boolean;onShopClick:(id:number)=>void}) {
  return <div className="page-in space-y-16 sm:space-y-24">
    <section className="relative isolate min-h-[500px] overflow-hidden rounded-[2rem] border border-border bg-[#212638] text-[#fff8e7] shadow-md sm:min-h-[590px]">
      {site.heroImageUrl && <img src={site.heroImageUrl} alt="" className="absolute inset-0 -z-20 h-full w-full object-cover opacity-40"/>}
      <div className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_68%_45%,hsl(15_85%_54%/.24),transparent_46%),linear-gradient(90deg,#212638_0%,hsl(224_26%_18%/.94)_48%,hsl(224_26%_18%/.54)_100%)]"/>
      <div className="absolute right-[-8%] top-[12%] -z-10 hidden aspect-square w-[44%] rounded-full border border-white/10 lg:block"><div className="absolute inset-[12%] rounded-full border border-dashed border-white/15"/><img src={site.logoUrl||defaultLogoUrl} alt="" className="absolute left-1/2 top-1/2 h-[46%] w-[46%] -translate-x-1/2 -translate-y-1/2 rounded-[2rem] border border-white/15 shadow-xl"/></div>
      <div className="relative flex min-h-[500px] max-w-3xl flex-col justify-center px-6 py-12 sm:min-h-[590px] sm:px-12 lg:px-16">
        <div className="mb-6 flex items-center gap-2"><span className="h-2 w-2 animate-pulse rounded-full bg-[#b4d8a4]"/><span className="mono text-[10px] font-bold uppercase tracking-[.22em] text-[#d5d9c9]">{text.eyebrow}</span></div>
        <h1 className="display max-w-2xl text-[clamp(3.3rem,8vw,6.9rem)] font-bold leading-[.91]">{text.heroTitle}</h1>
        <p className="mt-7 max-w-lg text-base leading-7 text-white/70 sm:text-lg">{text.heroDescription}</p>
        <div className="mt-9 flex flex-wrap gap-3"><a href={site.discordUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 rounded-full bg-primary px-6 py-3.5 font-bold text-primary-foreground shadow-md transition-transform hover:-translate-y-1"><Swords size={17}/>{text.join}<ArrowRight size={16}/></a><Link href="/wiki" className="inline-flex items-center gap-2 rounded-full border border-white/25 px-6 py-3.5 font-bold text-white hover:bg-white/10">{tx.learn}<BookOpen size={16}/></Link></div>
        <div className="mt-12 flex flex-wrap gap-x-8 gap-y-4 border-t border-white/15 pt-6">
          <div><p className="mono mb-1 text-[9px] uppercase tracking-[.16em] text-white/50">{text.ipLabel}</p><button disabled={!site.serverIp} onClick={copyIp} className="inline-flex items-center gap-2 font-semibold hover:text-[#ffe080] disabled:cursor-default disabled:opacity-65" aria-label={`${tx.copy} ${site.serverIp||text.ipNotConfigured}`}><span className="mono text-sm">{site.serverIp||text.ipNotConfigured}</span>{site.serverIp&&(copied?<Check size={14}/>:<Clipboard size={14}/>) }<span className="sr-only">{copied?tx.copied:tx.copy}</span></button></div>
          <div><p className="mono mb-1 text-[9px] uppercase tracking-[.16em] text-white/50">{text.versionLabel}</p><span className="mono text-sm font-semibold">{site.serverVersion||text.ipNotConfigured}</span></div>
          <div><p className="mono mb-1 text-[9px] uppercase tracking-[.16em] text-white/50">{text.discordLabel}</p><a href={site.discordUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 text-sm font-semibold hover:text-[#ffe080]">{text.discord}<ExternalLink size={14}/></a></div>
        </div>
      </div>
      <div className="absolute bottom-5 right-6 hidden items-center gap-2 text-[10px] font-bold uppercase tracking-[.2em] text-white/45 md:flex">{text.heroFooter} <ArrowDownRight size={15}/></div>
    </section>
    <section className="grid gap-9 lg:grid-cols-[.88fr_1.12fr] lg:items-center">
      <div><p className="mono mb-4 text-[10px] font-bold uppercase tracking-[.2em] text-primary">{text.storyKicker}</p><h2 className="display max-w-xl text-4xl font-bold leading-[1.05] sm:text-5xl">{text.aboutTitle}</h2><p className="mt-5 max-w-xl leading-7 text-muted-foreground">{text.aboutBody}</p><Link href="/suggestion" className="mt-6 inline-flex items-center gap-2 font-bold text-primary hover:gap-3 transition-all">{tx.suggest}<ArrowRight size={16}/></Link></div>
      <div className="grid grid-cols-2 gap-3 sm:gap-4"><div className="min-h-36 rounded-3xl bg-[#e1d9c7] p-5 sm:p-7"><Compass className="mb-7 text-primary" size={23}/><p className="display text-2xl font-bold">{text.cardExplore}</p><p className="mt-1 text-sm text-muted-foreground">{text.cardExploreBody}</p></div><div className="mt-8 min-h-36 rounded-3xl bg-[#d5dfc9] p-5 sm:p-7"><Users className="mb-7 text-accent" size={23}/><p className="display text-2xl font-bold">{text.cardTogether}</p><p className="mt-1 text-sm text-muted-foreground">{text.cardTogetherBody}</p></div><div className="min-h-36 rounded-3xl bg-[#f3d990] p-5 sm:p-7"><Zap className="mb-7 text-[#a85431]" size={23}/><p className="display text-2xl font-bold">{text.cardPace}</p><p className="mt-1 text-sm text-foreground/65">{text.cardPaceBody}</p></div><div className="mt-8 min-h-36 rounded-3xl bg-[#d9d8e1] p-5 sm:p-7"><Shield className="mb-7 text-[#535b76]" size={23}/><p className="display text-2xl font-bold">{text.cardSafe}</p><p className="mt-1 text-sm text-muted-foreground">{text.cardSafeBody}</p></div></div>
    </section>
    <section><SectionHeading kicker={text.guideKicker} title={text.wikiTitle} copy={text.wikiBody}/><State loading={loading} error={error} retry={retry} tx={tx}/>{!loading&&!error&&wiki.length===0?<EmptyPanel tx={tx}/>:<div className="grid gap-4 md:grid-cols-3">{wiki.slice(0,3).map((p,i)=><WikiCard key={p.id} page={p} index={i} tx={tx}/>)}</div>}<div className="mt-5 text-right"><Link href="/wiki" className="text-sm font-bold text-primary">{tx.viewAll} <ArrowRight className="inline" size={15}/></Link></div></section>
    <section className="rounded-[2rem] bg-[#e8dfce] p-6 sm:p-10"><SectionHeading kicker={text.storeKicker} title={text.shopTitle} copy={text.shopBody}/><State loading={shopLoading} error={shopError} retry={retryShop} tx={tx}/>{!shopLoading&&!shopError&&shop.length===0?<EmptyPanel tx={tx}/>:!shopLoading&&!shopError&&<div className="grid gap-4 md:grid-cols-3">{shop.slice(0,3).map((item)=> <ShopCard key={item.id} item={item} tx={tx} onClick={()=>onShopClick(item.id)}/>)}</div>}<div className="mt-6 text-right"><Link href="/boutique" className="text-sm font-bold text-primary">{tx.viewAll} <ArrowRight className="inline" size={15}/></Link></div></section>
    <section className="flex flex-col items-start justify-between gap-7 rounded-[2rem] bg-primary px-6 py-9 text-primary-foreground sm:flex-row sm:items-center sm:px-10 sm:py-12"><div><p className="mono mb-3 text-[10px] font-bold uppercase tracking-[.2em] opacity-70">{text.communityKicker}</p><h2 className="display text-3xl font-bold sm:text-4xl">{text.communityTitle}</h2><p className="mt-2 max-w-lg text-sm leading-6 opacity-80">{text.communityBody}</p></div><a href={site.discordUrl} target="_blank" rel="noreferrer" className="inline-flex shrink-0 items-center gap-2 rounded-full bg-[#fff4dd] px-5 py-3 font-bold text-foreground hover:-translate-y-0.5 transition-transform">{text.discord}<ArrowUpRight size={16}/></a></section>
  </div>;
}
function EmptyPanel({tx}:{tx:typeof words.fr}){return <div className="rounded-2xl border border-dashed border-border bg-card/50 px-6 py-12 text-center"><CircleHelp className="mx-auto mb-3 text-muted-foreground" size={26}/><p className="text-sm text-muted-foreground">{tx.empty}</p></div>}
function WikiCard({page,index,tx}:{page:ImmortalWikiPage;index:number;tx:UiText}) { return <Link href={`/wiki/${page.slug}`} className="group overflow-hidden rounded-2xl border border-border bg-card shadow-sm transition-transform hover:-translate-y-1" data-testid={`card-wiki-${page.id}`}>{page.imageUrl?<img src={page.imageUrl} alt="" className="h-40 w-full object-cover"/>:<div className={`grid h-40 place-items-center ${index%2?'bg-[#d7dfd0]':'bg-[#f1dc9b]'}`}><BookOpen size={34} className="text-foreground/65"/></div>}<div className="p-5"><span className="mono text-[10px] uppercase tracking-[.16em] text-primary">{tx.fieldNote} {String(index+1).padStart(2,'0')}</span><h3 className="display mt-2 text-xl font-bold">{page.title}</h3><p className="mt-3 line-clamp-2 text-sm leading-6 text-muted-foreground">{page.body}</p><span className="mt-4 inline-flex items-center gap-2 text-sm font-bold">{tx.readMore} <ArrowRight size={14} className="transition-transform group-hover:translate-x-1"/></span></div></Link> }
function ShopCard({item,tx,onClick}:{item:ImmortalShopItem;tx:typeof words.fr;onClick:()=>void}) { return <article className="overflow-hidden rounded-2xl border border-border bg-card shadow-sm"><div className="relative grid h-48 place-items-center bg-[#d9d3c6]">{item.imageUrl?<img src={item.imageUrl} alt={item.title} className="h-full w-full object-cover"/>:<Package size={42} className="text-foreground/40"/>}<span className="absolute right-3 top-3 rounded-full bg-background px-3 py-1.5 mono text-xs font-bold">{(item.priceCents/100).toFixed(2)} {item.currency}</span></div><div className="p-5"><h3 className="display text-xl font-bold">{item.title}</h3><p className="mt-2 min-h-10 text-sm leading-5 text-muted-foreground">{item.description}</p><a href={item.linkUrl||undefined} aria-disabled={!item.linkUrl} target={item.linkUrl?'_blank':undefined} rel="noreferrer" onClick={(event)=>{if(!item.linkUrl){event.preventDefault();return;}onClick();}} className={`mt-4 inline-flex w-full items-center justify-center gap-2 rounded-full bg-foreground px-4 py-3 text-sm font-bold text-background hover:bg-primary hover:text-primary-foreground ${!item.linkUrl?'cursor-not-allowed opacity-50':''}`}>{item.buttonLabel||tx.view}<ExternalLink size={14}/></a></div></article> }
function StorePage({items,tx,loading,error,retry,onClick}:{items:ImmortalShopItem[];tx:UiText;loading:boolean;error:boolean;retry:()=>void;onClick:(id:number)=>void}) {return <div className="page-in"><div className="mb-10 border-b border-border pb-8"><p className="mono mb-3 text-[10px] uppercase tracking-[.2em] text-primary">{tx.storeKicker}</p><h1 className="display text-5xl font-bold sm:text-6xl">{tx.shop}</h1><p className="mt-3 max-w-xl text-muted-foreground">{tx.storeDescription}</p></div><State loading={loading} error={error} retry={retry} tx={tx}/>{!loading&&!error&&items.length===0?<EmptyPanel tx={tx}/>:<div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{items.map((item)=><ShopCard key={item.id} item={item} tx={tx} onClick={()=>onClick(item.id)}/>)}</div>}<p className="mt-8 text-xs text-muted-foreground">{tx.shopDisclaimer}</p></div>}
function WikiPage({wiki,text,tx,lang,loading,error,retry}:{wiki:ImmortalWikiPage[];text:Record<string,string>;tx:typeof words.fr;lang:Language;loading:boolean;error:boolean;retry:()=>void}){return <div className="page-in"><div className="mb-10 border-b border-border pb-8"><p className="mono mb-3 text-[10px] uppercase tracking-[.2em] text-primary">{text.wikiKicker}</p><h1 className="display text-5xl font-bold sm:text-6xl">{text.wikiTitle}</h1><p className="mt-3 max-w-xl text-muted-foreground">{text.wikiBody}</p></div><State loading={loading} error={error} retry={retry} tx={tx}/>{!loading&&!error&&wiki.length===0?<EmptyPanel tx={tx}/>:<div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">{wiki.map((p,i)=><WikiCard page={p} index={i} key={p.id} tx={tx}/>)}</div>}<span className="sr-only">{lang==='fr'?'Guide du monde':'World guide'}</span></div>}
function WikiDetail({wiki,text,tx}:{wiki:ImmortalWikiPage[];text:Record<string,string>;tx:typeof words.fr}){const params=useParams<{slug:string}>();const page=wiki.find((p)=>p.slug===params.slug);if(!page)return <div className="py-16 text-center"><CircleHelp className="mx-auto mb-4" size={32}/><p>{tx.noRecords}</p><Link href="/wiki" className="mt-4 inline-block font-bold text-primary">{tx.wiki}</Link></div>;return <article className="page-in mx-auto max-w-3xl"><Link href="/wiki" className="mb-8 inline-flex items-center gap-2 text-sm font-semibold text-muted-foreground hover:text-primary"><ChevronRight className="rotate-180" size={16}/>{tx.wiki}</Link>{page.imageUrl&&<img src={page.imageUrl} alt="" className="mb-8 max-h-[420px] w-full rounded-3xl object-cover"/>}<p className="mono mb-3 text-[10px] uppercase tracking-[.2em] text-primary">{text.wikiKicker}</p><h1 className="display text-4xl font-bold sm:text-6xl">{page.title}</h1><div className="prose prose-stone mt-8 max-w-none whitespace-pre-wrap leading-8 text-foreground/80">{page.body}</div></article>}
function SuggestionPage({tx,busy,onSubmit}:{tx:UiText;busy:boolean;onSubmit:(data:{discordMinecraft:string;ideaTitle:string;ideaDescription:string;utility:string},reset:()=>void)=>void}) {
  const submit=(e:FormEvent<HTMLFormElement>)=>{
    e.preventDefault();
    const form=e.currentTarget;
    const f=new FormData(form);
    onSubmit({
      discordMinecraft:String(f.get('contact')).trim(),
      ideaTitle:String(f.get('title')).trim(),
      ideaDescription:String(f.get('description')).trim(),
      utility:String(f.get('utility')).trim(),
    },()=>form.reset());
  };
  return <div className="page-in mx-auto grid max-w-5xl gap-10 lg:grid-cols-[.8fr_1.2fr] lg:items-start"><div className="pt-4"><p className="mono mb-3 text-[10px] uppercase tracking-[.2em] text-primary">{tx.suggestionKicker}</p><h1 className="display text-5xl font-bold leading-[1.02] sm:text-6xl">{tx.suggest}<br/>{tx.ideaHeading}</h1><p className="mt-5 max-w-sm leading-7 text-muted-foreground">{tx.ideaIntro}</p><div className="mt-9 rounded-2xl bg-[#e7dfcf] p-5"><MessageSquareText className="mb-3 text-primary" size={22}/><p className="font-semibold">{tx.ideaAside}</p><p className="mt-1 text-sm text-muted-foreground">{tx.ideaCommunity}</p></div></div><form onSubmit={submit} className="space-y-5 rounded-3xl border border-border bg-card p-5 shadow-sm sm:p-8"><Field label={tx.contact} name="contact" required maxLength={120} placeholder={tx.contactPlaceholder}/><Field label={tx.title} name="title" required maxLength={160}/><Field label={tx.description} name="description" required multiline maxLength={5000} rows={5}/><Field label={tx.utility} name="utility" required multiline maxLength={3000} rows={4}/><button disabled={busy} className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-primary px-5 py-3.5 font-bold text-primary-foreground disabled:opacity-60">{busy?tx.loading:tx.send}<ArrowRight size={16}/></button></form></div>;
}
function Field({label,name,required,placeholder,maxLength,minLength,min,step,multiline,rows,type='text',autoComplete,defaultValue,value,onChange}:{label:string;name:string;required?:boolean;placeholder?:string;maxLength?:number;minLength?:number;min?:number;step?:number|string;multiline?:boolean;rows?:number;type?:string;autoComplete?:string;defaultValue?:string|number;value?:string|number;onChange?:(event:ChangeEvent<HTMLInputElement|HTMLTextAreaElement>)=>void}) {
  const cls='mt-1.5 w-full rounded-xl border border-input bg-background px-4 py-3 text-sm outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/15';
  const inputValueProps=value===undefined?{defaultValue}:{value};
  return <label className="block text-sm font-semibold">{label}{required&&<span className="ml-1 text-primary">*</span>}{multiline?<textarea className={`${cls} resize-y`} name={name} required={required} placeholder={placeholder} maxLength={maxLength} minLength={minLength} rows={rows||4} onChange={onChange} {...inputValueProps}/>:<input className={cls} name={name} type={type} required={required} placeholder={placeholder} maxLength={maxLength} minLength={minLength} min={min} step={step} autoComplete={autoComplete} onChange={onChange} {...inputValueProps}/>}</label>;
}
function AuthPage({lang,siteName,logoUrl,mode,tx,busy,showPass,togglePass,onSubmit}:{lang:Language;siteName:string;logoUrl:string;mode:'login'|'register';tx:UiText;busy:boolean;showPass:boolean;togglePass:()=>void;onSubmit:(data:{username:string;password:string})=>void}){const fr=lang==='fr';const submit=(e:FormEvent<HTMLFormElement>)=>{e.preventDefault();const f=new FormData(e.currentTarget);onSubmit({username:String(f.get('username')),password:String(f.get('password'))});};return <div className="page-in mx-auto grid max-w-5xl gap-10 lg:grid-cols-[1fr_.9fr] lg:items-center"><div className="hidden min-h-[520px] flex-col justify-between overflow-hidden rounded-[2rem] bg-[#242b3e] p-9 text-[#fff5de] lg:flex"><div><div className="mono text-[10px] uppercase tracking-[.2em] text-[#f0bd61]">{siteName} / {fr?'ESPACE MEMBRE':'MEMBER ACCESS'}</div><h1 className="display mt-12 text-6xl font-bold leading-[.95]">{mode==='login'?tx.loginReturnTitle:tx.registerTitle}</h1><p className="mt-5 max-w-sm leading-7 text-white/65">{mode==='login'?tx.loginReturnCopy:tx.registerCopy}</p></div><img src={logoUrl||defaultLogoUrl} alt={`${siteName} logo`} className="h-32 w-32 rounded-3xl border border-white/20 shadow-lg"/></div><div className="rounded-3xl border border-border bg-card p-6 shadow-sm sm:p-9"><p className="mono text-[10px] uppercase tracking-[.2em] text-primary">{tx.portalLabel}</p><h2 className="display mt-3 text-4xl font-bold">{mode==='login'?tx.login:tx.register}</h2><p className="mt-2 text-sm text-muted-foreground">{mode==='login'?tx.loginReturnCopy:tx.registerCopy}</p><form onSubmit={submit} className="mt-8 space-y-5"><Field label={tx.username} name="username" required minLength={2} maxLength={24} autoComplete="username" placeholder={tx.usernamePlaceholder}/><label className="block text-sm font-semibold">{tx.password}<span className="relative mt-1.5 block"><input className="w-full rounded-xl border border-input bg-background px-4 py-3 pr-12 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/15" name="password" type={showPass?'text':'password'} minLength={4} maxLength={72} required autoComplete={mode==='login'?'current-password':'new-password'}/><button type="button" onClick={togglePass} className="absolute right-3 top-1/2 -translate-y-1/2 rounded p-1 text-muted-foreground" aria-label={showPass?(fr?'Masquer le mot de passe':'Hide password'):(fr?'Afficher le mot de passe':'Show password')}>{showPass?<EyeOff size={17}/>:<Eye size={17}/>}</button></span></label><p className="-mt-3 text-xs text-muted-foreground">{tx.minPass} · {tx.usernameHelp}</p><button disabled={busy} className="w-full rounded-full bg-primary px-5 py-3.5 font-bold text-primary-foreground disabled:opacity-60">{busy?tx.loading:(mode==='login'?tx.login:tx.register)}</button></form>{mode==='register'&&<p className="mt-5 rounded-xl bg-[#eee6d6] p-3 text-xs leading-5 text-muted-foreground"><Crown className="mr-2 inline text-primary" size={14}/>{tx.firstAdmin}</p>}<p className="mt-6 text-center text-sm text-muted-foreground">{mode==='login'?tx.newMemberPrompt:tx.existingMemberPrompt} <Link href={mode==='login'?'/inscription':'/connexion'} className="font-bold text-primary">{mode==='login'?tx.register:tx.login}</Link></p></div></div>}
function ProfilePage({user,loading,lang,siteName,tx,onLogout}:{user:ImmortalUser|undefined;loading:boolean;lang:Language;siteName:string;tx:UiText;onLogout:()=>void}){if(loading)return <div className="mx-auto h-64 max-w-2xl animate-pulse rounded-3xl bg-muted"/>;if(!user)return <div className="mx-auto max-w-xl rounded-3xl border border-border bg-card p-8 text-center"><Users className="mx-auto mb-4 text-primary" size={30}/><h1 className="display text-3xl font-bold">{tx.profile}</h1><p className="mt-2 text-muted-foreground">{tx.loginToProfile}</p><Link href="/connexion" className="mt-5 inline-flex rounded-full bg-primary px-5 py-3 font-bold text-primary-foreground">{tx.login}</Link></div>;return <div className="page-in mx-auto max-w-3xl"><p className="mono text-[10px] uppercase tracking-[.2em] text-primary">{siteName} / {tx.profile}</p><div className="mt-4 flex flex-col justify-between gap-6 rounded-3xl border border-border bg-card p-6 shadow-sm sm:flex-row sm:items-center sm:p-9"><div className="flex items-center gap-5"><div className="grid h-16 w-16 place-items-center rounded-2xl bg-[#f0d68a] display text-2xl font-bold">{user.username.slice(0,1).toUpperCase()}</div><div><h1 className="display text-3xl font-bold">{user.username}</h1><p className="mt-1 text-sm text-muted-foreground">{user.isAdmin?tx.adminLabel:tx.memberLabel} · {tx.joinedLabel} {new Date(user.createdAt).toLocaleDateString(lang==='fr'?'fr-FR':'en-GB')}</p></div></div>{user.isAdmin&&<Link href="/admin" className="inline-flex items-center gap-2 rounded-full bg-foreground px-5 py-3 font-bold text-background"><Shield size={16}/>{tx.admin}</Link>}<button onClick={onLogout} className="inline-flex items-center gap-2 rounded-full border border-border px-5 py-3 font-bold hover:bg-muted"><LogOut size={16}/>{tx.logout}</button></div></div>}

type AdminProps = {
  user:ImmortalUser|undefined; loading:boolean; tx:typeof words.fr; lang:Language; site:ImmortalSiteSettings;
  wiki:ImmortalWikiPage[];items:ImmortalShopItem[];suggestions:ImmortalSuggestion[];users:ImmortalUser[];
  analytics:any;sales:any[];bot:ImmortalBotConfig|undefined;siteBusy:boolean;
  onSaveSite:(data:ImmortalSiteSettings)=>void;onSaveWiki:(data:any,id?:number)=>void;onDeleteWiki:(id:number)=>void;
  editWiki:ImmortalWikiPage|null;setEditWiki:(x:ImmortalWikiPage|null)=>void;onSaveItem:(data:any,id?:number)=>void;
  onDeleteItem:(id:number)=>void;editItem:ImmortalShopItem|null;setEditItem:(x:ImmortalShopItem|null)=>void;
  onSuggestion:(id:number,status:'new'|'reviewing'|'accepted'|'declined')=>void;onDeleteSuggestion:(id:number)=>void;
  onCreateUser:(data:any)=>void;onUpdateUser:(id:number,data:any)=>void;onDeleteUser:(id:number)=>void;
  onSale:(data:any)=>void;onSaveBot:(data:ImmortalBotConfig)=>void;
  queryStates:{wiki:boolean;shop:boolean;suggestions:boolean;users:boolean;sales:boolean};
};
const adminTabs: {id:AdminTab;icon:typeof Shield}[]=[
  {id:'overview',icon:Compass},{id:'site',icon:Image},{id:'wiki',icon:BookOpen},
  {id:'shop',icon:ShoppingBag},{id:'suggestions',icon:MessageSquareText},
  {id:'accounts',icon:Users},{id:'sales',icon:Package},{id:'bot',icon:Zap},
];
const adminTabLabels: Record<Language, Record<AdminTab, string>> = {
  fr: { overview: 'Vue d’ensemble', site: 'Site et images', wiki: 'Wiki', shop: 'Boutique', suggestions: 'Suggestions', accounts: 'Comptes', sales: 'Ventes', bot: 'Bot Discord' },
  en: { overview: 'Overview', site: 'Site and images', wiki: 'Wiki', shop: 'Store', suggestions: 'Suggestions', accounts: 'Accounts', sales: 'Sales', bot: 'Discord bot' },
};
function AdminPage(p:AdminProps) {
  const [tab,setTab]=useState<AdminTab>('overview');
  const [code,setCode]=useState('');
  const unlock=useImmortalAdminUnlock();
  const logout=useImmortalLogout();
  const qc=useQueryClient();
  const submitCode=(event:FormEvent<HTMLFormElement>)=>{
    event.preventDefault();
    unlock.mutate({data:{code}},{onSuccess:(admin)=>{setCode('');qc.setQueryData(getImmortalGetMeQueryKey(),admin);}});
  };
  const lockPanel=()=>logout.mutate(undefined,{onSuccess:()=>window.location.reload()});
  if(p.loading)return <div className="mx-auto max-w-6xl animate-pulse"><div className="h-12 w-64 rounded bg-muted"/><div className="mt-7 h-80 rounded-3xl bg-muted"/></div>;
  if(!p.user?.isAdmin) {
    const unlockStatus=(unlock.error as {status?:number}|null)?.status;
    const unlockErrorMessage=p.lang==='fr'
      ? unlockStatus===401?'Code incorrect.':unlockStatus===429?'Trop de tentatives. Réessaie dans 15 minutes.':unlockStatus===503?'Le code admin n’est pas configuré sur le site publié.':unlockStatus!==undefined&&unlockStatus>=500?'Le serveur n’a pas pu créer la session admin. La base de production doit être synchronisée en republiant le projet.':'Impossible de joindre le serveur. Vérifie la connexion et réessaie.'
      : unlockStatus===401?'Incorrect code.':unlockStatus===429?'Too many attempts. Try again in 15 minutes.':unlockStatus===503?'The admin code is not configured on the published site.':unlockStatus!==undefined&&unlockStatus>=500?'The server could not create the admin session. The production database must be synchronized by republishing the project.':'Could not reach the server. Check the connection and try again.';
    return <div className="mx-auto max-w-xl rounded-3xl border border-border bg-card p-8 text-center shadow-sm sm:p-10">
      <Shield className="mx-auto mb-4 text-primary" size={30}/>
      <p className="mono text-[10px] uppercase tracking-[.2em] text-primary">{p.lang==='fr'?'IMMORTAL / ACCÈS ADMIN':'IMMORTAL / ADMIN ACCESS'}</p>
      <h1 className="display mt-3 text-3xl font-bold">{p.tx.adminPanel}</h1>
      <p className="mt-3 text-muted-foreground">{p.lang==='fr'?'Saisis le code d’accès pour ouvrir le panel.':'Enter the access code to open the admin panel.'}</p>
      <form onSubmit={submitCode} className="mt-7 space-y-4 text-left">
        <label className="block text-sm font-semibold">{p.lang==='fr'?'Code d’accès':'Access code'}<input type="password" inputMode="numeric" autoComplete="off" required maxLength={128} value={code} onChange={(event)=>setCode(event.target.value)} className="mt-2 w-full rounded-xl border border-input bg-background px-4 py-3 text-center font-mono text-lg tracking-[.25em] outline-none focus:border-primary focus:ring-2 focus:ring-primary/15"/></label>
        {unlock.isError&&<p role="alert" className="text-sm text-destructive">{unlockErrorMessage}</p>}
        <button disabled={unlock.isPending||!code} className="w-full rounded-full bg-primary px-5 py-3.5 font-bold text-primary-foreground disabled:opacity-60">{unlock.isPending?(p.lang==='fr'?'Vérification…':'Checking…'):(p.lang==='fr'?'Accéder au panel':'Open admin panel')}</button>
        <p className="text-center text-xs text-muted-foreground">{p.lang==='fr'?'La session admin expire après 2 heures.':'The admin session expires after 2 hours.'}</p>
      </form>
    </div>;
  }
  return <div className="page-in">
      <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end"><div><p className="mono mb-2 text-[10px] uppercase tracking-[.2em] text-primary">{p.lang==='fr'?'IMMORTAL / ADMINISTRATION':'IMMORTAL / CONTROL ROOM'}</p><h1 className="display text-4xl font-bold sm:text-5xl">{p.tx.admin}</h1><p className="mt-2 text-sm text-muted-foreground">{p.user.id===-1?(p.lang==='fr'?'Accès validé par code':'Access verified by code'):(p.lang==='fr'?'Connecté en tant que':'Signed in as')} <span className="font-semibold text-foreground">{p.user.username}</span>{p.user.id!==-1&&<> · {p.lang==='fr'?'Réglages du site':'Site configuration'}</>}</p></div><div className="flex flex-wrap gap-2 self-start">{p.user.id===-1&&<button onClick={lockPanel} className="inline-flex items-center gap-2 rounded-full border border-border px-4 py-2.5 text-sm font-semibold hover:bg-card"><LogOut size={15}/>{p.lang==='fr'?'Verrouiller le panel':'Lock panel'}</button>}<Link href="/" className="inline-flex items-center gap-2 rounded-full border border-border px-4 py-2.5 text-sm font-semibold hover:bg-card"><ArrowUpRight size={15}/>{p.lang==='fr'?'Site public':'Public site'}</Link></div></div>
    <div className="grid gap-7 lg:grid-cols-[220px_minmax(0,1fr)]">
       <aside className="flex gap-2 overflow-x-auto pb-2 lg:block lg:space-y-1 lg:overflow-visible lg:pb-0" aria-label="Admin sections">{adminTabs.map(({id,icon:Icon})=><button key={id} onClick={()=>setTab(id)} className={`flex shrink-0 items-center gap-3 rounded-xl px-4 py-3 text-sm font-semibold transition-colors lg:w-full ${tab===id?'bg-foreground text-background':'text-muted-foreground hover:bg-card hover:text-foreground'}`}><Icon size={16}/>{adminTabLabels[p.lang][id]}</button>)}</aside>
      <section className="min-w-0 rounded-3xl border border-border bg-card p-4 shadow-sm sm:p-7">
        {tab==='overview'&&<AdminOverview p={p} setTab={setTab}/>}
        {tab==='site'&&<SiteEditor site={p.site} busy={p.siteBusy} lang={p.lang} onSave={p.onSaveSite}/>}
        {tab==='wiki'&&<WikiManager lang={p.lang} pages={p.wiki} loading={p.queryStates.wiki} edit={p.editWiki} setEdit={p.setEditWiki} save={p.onSaveWiki} remove={p.onDeleteWiki}/>}
        {tab==='shop'&&<ShopManager lang={p.lang} items={p.items} loading={p.queryStates.shop} edit={p.editItem} setEdit={p.setEditItem} save={p.onSaveItem} remove={p.onDeleteItem}/>}
        {tab==='suggestions'&&<SuggestionManager lang={p.lang} items={p.suggestions} loading={p.queryStates.suggestions} change={p.onSuggestion} remove={p.onDeleteSuggestion}/>}
        {tab==='accounts'&&<AccountsManager lang={p.lang} users={p.users} loading={p.queryStates.users} create={p.onCreateUser} update={p.onUpdateUser} remove={p.onDeleteUser}/>}
         {tab==='sales'&&<SalesManager items={p.items} sales={p.sales} analytics={p.analytics} loading={p.queryStates.sales} lang={p.lang} record={p.onSale}/>}
        {tab==='bot'&&<BotEditor lang={p.lang} bot={p.bot} save={p.onSaveBot}/>}
      </section>
    </div>
  </div>;
}
function AdminOverview({p,setTab}:{p:AdminProps;setTab:(x:AdminTab)=>void}) {
  const fr = p.lang === 'fr';
  const analytics = p.analytics;
  return <div>
    <SectionHeading kicker={fr?'CONSOLE / VUE D’ENSEMBLE':'CONTROL ROOM / OVERVIEW'} title={fr?'Le serveur, en un regard.':'The server, at a glance.'} copy={fr?'Gérez les informations, le wiki, la boutique et la communauté.':'Manage your server information, wiki, store, and community.'}/>
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
      <Metric label={fr?'Pages wiki publiées':'Published wiki pages'} value={p.wiki.filter(x=>x.published).length} icon={BookOpen}/>
      <Metric label={fr?'Articles visibles':'Visible store items'} value={p.items.filter(x=>x.visible).length} icon={ShoppingBag}/>
      <Metric label={fr?'Suggestions à examiner':'Suggestions to review'} value={p.suggestions.filter(x=>x.status==='new').length} icon={MessageSquareText}/>
      <Metric label={fr?'Comptes membres':'Member accounts'} value={p.users.length} icon={Users}/>
    </div>
    <div className="mt-4 grid gap-4 lg:grid-cols-2">
      <div className="rounded-2xl bg-[#eee6d6] p-5">
        <p className="mono text-[10px] uppercase tracking-[.16em] text-muted-foreground">{fr?'ACTIVITÉ DE LA BOUTIQUE':'STORE ACTIVITY'}</p>
        <div className="mt-4 flex items-end justify-between">
          <div><p className="display text-3xl font-bold">{analytics?.totalClicks??0}</p><p className="text-sm text-muted-foreground">{fr?'Clics sortants':'Outbound clicks'}</p></div>
          <div className="text-right"><p className="display text-3xl font-bold">{analytics?.totalSales??0}</p><p className="text-sm text-muted-foreground">{fr?'Ventes confirmées':'Confirmed sales'}</p></div>
        </div>
        <button onClick={()=>setTab('sales')} className="mt-4 text-sm font-bold text-primary">{fr?'Voir les ventes':'Review sales'} <ArrowRight className="inline" size={14}/></button>
      </div>
      <div className="rounded-2xl bg-[#dbe2d5] p-5">
        <p className="mono text-[10px] uppercase tracking-[.16em] text-muted-foreground">{fr?'IDENTITÉ DU SERVEUR':'SERVER IDENTITY'}</p>
        <h3 className="display mt-3 text-2xl font-bold">{p.site.siteName}</h3>
        <p className="mono mt-1 text-sm">{p.site.serverIp||p.tx.ipNotConfigured}</p>
        <button onClick={()=>setTab('site')} className="mt-5 text-sm font-bold text-primary">{fr?'Modifier les réglages':'Edit site settings'} <ArrowRight className="inline" size={14}/></button>
      </div>
    </div>
    <div className="mt-5 flex flex-wrap gap-2">{adminTabs.slice(1).map(t=><button key={t.id} onClick={()=>setTab(t.id)} className="rounded-full border border-border px-3.5 py-2 text-xs font-bold hover:bg-muted">{adminTabLabels[p.lang][t.id]}</button>)}</div>
  </div>;
}
function Metric({label,value,icon:Icon}:{label:string;value:string|number;icon:typeof Shield}){return <div className="rounded-2xl border border-border p-4"><div className="flex items-center justify-between"><span className="text-xs font-semibold text-muted-foreground">{label}</span><Icon size={16} className="text-primary"/></div><p className="display mt-4 text-3xl font-bold">{value}</p></div>}
function SiteEditor({site,busy,lang,onSave}:{site:ImmortalSiteSettings;busy:boolean;lang:Language;onSave:(s:ImmortalSiteSettings)=>void}) {
  const [data,setData]=useState<ImmortalSiteSettings>({...site,logoUrl:site.logoUrl||defaultLogoUrl});
  useEffect(()=>setData({...site,logoUrl:site.logoUrl||defaultLogoUrl}),[site]);
  const updateMap=(locale:Language,key:string,value:string)=>setData(old=>({...old,[locale]:{...old[locale],[key]:value}}));
  const fr=lang==='fr';
  const knownKeys=new Set([...Object.keys(fallbackSettings.fr),...Object.keys(words.fr),...Object.keys(extraWords.fr),...Object.keys(extraWords.en)]);
  const copyKeys=[...new Set([...knownKeys,...Object.keys(data.fr||{}),...Object.keys(data.en||{})])].filter(key=>knownKeys.has(key));
  const submit=(e:FormEvent<HTMLFormElement>)=>{e.preventDefault();const f=new FormData(e.currentTarget);onSave({...data,siteName:String(f.get('brandName')),serverIp:String(f.get('serverIp')),serverVersion:String(f.get('serverVersion')),discordUrl:String(f.get('discordUrl')),logoUrl:String(f.get('logoUrl')),heroImageUrl:String(f.get('heroImageUrl'))});};
  return <div>
    <SectionHeading kicker={fr?'IDENTITÉ / ÉDITEUR':'IDENTITY / EDITOR'} title={fr?'Personnalisez votre serveur.':'Make the world yours.'} copy={fr?'Les textes visibles peuvent être modifiés en français et en anglais. Les images acceptent une URL ou un chemin public.':'Visible site text is editable in French and English. Images accept a URL or public path.'}/>
    <form onSubmit={submit} className="space-y-7">
      <div>
        <h3 className="display mb-3 text-xl font-bold">{fr?'Identité du serveur':'Server identity'}</h3>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label={fr?'Nom du serveur':'Server name'} name="brandName" required value={data.siteName} onChange={e=>setData(old=>({...old,siteName:e.target.value}))}/>
          <Field label={fr?'Adresse IP':'Server IP'} name="serverIp" value={data.serverIp} onChange={e=>setData(old=>({...old,serverIp:e.target.value}))}/>
          <Field label={fr?'Version Minecraft':'Minecraft version'} name="serverVersion" value={data.serverVersion} onChange={e=>setData(old=>({...old,serverVersion:e.target.value}))}/>
          <Field label={fr?'Lien Discord':'Discord invite URL'} name="discordUrl" value={data.discordUrl} onChange={e=>setData(old=>({...old,discordUrl:e.target.value}))}/>
          <Field label={fr?'Logo — URL ou chemin':'Logo — URL or path'} name="logoUrl" value={data.logoUrl} onChange={e=>setData(old=>({...old,logoUrl:e.target.value}))}/>
          <Field label={fr?'Image d’accueil — URL ou chemin':'Hero image — URL or path'} name="heroImageUrl" value={data.heroImageUrl} onChange={e=>setData(old=>({...old,heroImageUrl:e.target.value}))}/>
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
          {data.logoUrl&&<img src={data.logoUrl} alt={fr?'Aperçu du logo':'Logo preview'} className="h-12 w-12 rounded-lg border border-border object-cover"/>}
          {data.heroImageUrl&&<img src={data.heroImageUrl} alt={fr?'Aperçu de l’image d’accueil':'Hero image preview'} className="h-12 w-20 rounded-lg border border-border object-cover"/>}
          <span><Image className="mr-1 inline" size={13}/>{fr?'URL/chemin uniquement. Les fichiers image ne sont pas téléversés.':'URL/path only. Image files are not uploaded.'}</span>
        </div>
      </div>
      <h3 className="display text-xl font-bold">{fr?'Textes visibles · FR / EN':'Visible text · FR / EN'}</h3>
      <div className="space-y-5">
        {copyKeys.map(key=><div key={key} className="rounded-2xl border border-border p-4">
          <label className="mono mb-3 block text-[10px] font-bold uppercase tracking-[.16em]">{key}</label>
          <div className="grid gap-3 md:grid-cols-2">
            <label className="text-xs font-bold text-muted-foreground">Français<textarea value={data.fr[key]??''} onChange={e=>updateMap('fr',key,e.target.value)} rows={key.toLowerCase().includes('body')||key.toLowerCase().includes('description')?3:2} className="mt-1 block w-full rounded-xl border border-input bg-background px-3 py-2.5 text-sm font-normal text-foreground outline-none focus:border-primary"/></label>
            <label className="text-xs font-bold text-muted-foreground">English<textarea value={data.en[key]??''} onChange={e=>updateMap('en',key,e.target.value)} rows={key.toLowerCase().includes('body')||key.toLowerCase().includes('description')?3:2} className="mt-1 block w-full rounded-xl border border-input bg-background px-3 py-2.5 text-sm font-normal text-foreground outline-none focus:border-primary"/></label>
          </div>
        </div>)}
      </div>
      <button disabled={busy} className="inline-flex items-center gap-2 rounded-full bg-primary px-6 py-3 font-bold text-primary-foreground disabled:opacity-50"><Save size={16}/>{busy?(fr?'Enregistrement…':'Saving…'):(fr?'Enregistrer tous les réglages':'Save all site settings')}</button>
    </form>
  </div>;
}
function WikiManager({lang,pages,loading,edit,setEdit,save,remove}:{lang:Language;pages:ImmortalWikiPage[];loading:boolean;edit:ImmortalWikiPage|null;setEdit:(p:ImmortalWikiPage|null)=>void;save:(d:any,id?:number)=>void;remove:(id:number)=>void}) {
  const fr=lang==='fr';
  const tx=words[lang];
  const submit=(e:FormEvent<HTMLFormElement>)=>{e.preventDefault();const f=new FormData(e.currentTarget);const data={title:String(f.get('title')).trim(),slug:String(f.get('slug')).trim().toLowerCase().replace(/\s+/g,'-'),body:String(f.get('body')),imageUrl:String(f.get('imageUrl')),position:Number(f.get('position')),published:f.get('published')==='on'};save(data,edit?.id);};
  return <div>
    <SectionHeading kicker={fr?'WIKI / ÉDITEUR':'KNOWLEDGE BASE / EDITOR'} title={fr?'Pages du wiki':'Wiki pages'} copy={fr?'Publiez les guides qui aideront les joueurs à découvrir le serveur.':'Publish the guides that help players discover the server.'}/>
    <form key={edit ? `edit-${edit.id}` : `new-${pages.length}`} onSubmit={submit} className="mb-7 rounded-2xl bg-[#f0eadf] p-4 sm:p-5">
      <div className="mb-4 flex items-center justify-between"><h3 className="display text-lg font-bold">{edit?(fr?'Modifier la page':'Edit page'):(fr?'Nouvelle page wiki':'New wiki page')}</h3>{edit&&<button type="button" onClick={()=>setEdit(null)} className="rounded-full p-2 hover:bg-background" aria-label={fr?'Annuler la modification':'Cancel editing'}><X size={16}/></button>}</div>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label={fr?'Titre':'Title'} name="title" required maxLength={120} defaultValue={edit?.title}/>
        <Field label="Slug" name="slug" required maxLength={140} defaultValue={edit?.slug}/>
        <Field label={fr?'Image — URL ou chemin':'Image — URL or path'} name="imageUrl" defaultValue={edit?.imageUrl}/>
        <Field label={fr?'Ordre d’affichage':'Display order'} name="position" type="number" defaultValue={edit?.position??0}/>
        <label className="flex items-center gap-2 text-sm font-semibold"><input name="published" type="checkbox" defaultChecked={edit?.published??true} className="accent-[hsl(var(--primary))]"/>{fr?'Publié':'Published'}</label>
      </div>
      <Field label={fr?'Contenu de la page':'Page content'} name="body" multiline rows={6} defaultValue={edit?.body}/>
      <button className="mt-4 inline-flex items-center gap-2 rounded-full bg-foreground px-5 py-2.5 text-sm font-bold text-background"><Save size={15}/>{edit?(fr?'Enregistrer la page':'Save page'):(fr?'Créer la page':'Create page')}</button>
    </form>
    {loading?<div className="h-40 animate-pulse rounded-2xl bg-muted"/>:pages.length===0?<EmptyPanel tx={tx}/>:<div className="divide-y divide-border rounded-2xl border border-border">{[...pages].sort((a,b)=>a.position-b.position).map(page=><div key={page.id} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between"><div className="flex items-center gap-3">{page.imageUrl?<img src={page.imageUrl} alt="" className="h-12 w-12 rounded-lg object-cover"/>:<BookOpen size={18} className="text-primary"/>}<div><p className="font-bold">{page.title}</p><p className="mono text-xs text-muted-foreground">/{page.slug} · {page.published?(fr?'Publié':'Published'):(fr?'Brouillon':'Draft')}</p></div></div><div className="flex gap-2"><button onClick={()=>setEdit(page)} className="inline-flex items-center gap-1 rounded-full border border-border px-3 py-2 text-xs font-bold"><Pencil size={13}/>{tx.edit}</button><button onClick={()=>remove(page.id)} className="inline-flex items-center gap-1 rounded-full border border-destructive/30 px-3 py-2 text-xs font-bold text-destructive"><Trash2 size={13}/>{tx.delete}</button></div></div>)}</div>}
  </div>;
}
function ShopManager({lang,items,loading,edit,setEdit,save,remove}:{lang:Language;items:ImmortalShopItem[];loading:boolean;edit:ImmortalShopItem|null;setEdit:(p:ImmortalShopItem|null)=>void;save:(d:any,id?:number)=>void;remove:(id:number)=>void}) {
  const fr=lang==='fr';
  const tx=words[lang];
  const submit=(e:FormEvent<HTMLFormElement>)=>{e.preventDefault();const f=new FormData(e.currentTarget);const data={title:String(f.get('title')).trim(),description:String(f.get('description')),priceCents:Math.round(Number(f.get('price'))*100),currency:String(f.get('currency')).toUpperCase(),buttonLabel:String(f.get('buttonLabel')),linkUrl:String(f.get('linkUrl')),imageUrl:String(f.get('imageUrl')),position:Number(f.get('position')),visible:f.get('visible')==='on'};save(data,edit?.id);};
  return <div>
    <SectionHeading kicker={fr?'BOUTIQUE / CATALOGUE':'STORE / CATALOG'} title={fr?'Articles de la boutique':'Shop items'} copy={fr?'Les liens externes comptent comme des clics, pas comme des achats. Enregistrez les ventes confirmées dans l’onglet Ventes.':'External links count as clicks, not purchases. Record confirmed sales in the Sales tab.'}/>
    <form key={edit ? `edit-${edit.id}` : `new-${items.length}`} onSubmit={submit} className="mb-7 rounded-2xl bg-[#f0eadf] p-4 sm:p-5">
      <div className="mb-4 flex items-center justify-between"><h3 className="display text-lg font-bold">{edit?(fr?'Modifier l’article':'Edit item'):(fr?'Nouvel article':'New item')}</h3>{edit&&<button type="button" onClick={()=>setEdit(null)} aria-label={fr?'Annuler la modification':'Cancel editing'}><X size={16}/></button>}</div>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label={fr?'Titre':'Title'} name="title" required defaultValue={edit?.title}/>
        <Field label={fr?'Prix':'Price'} name="price" type="number" min={0} step="0.01" defaultValue={edit?(edit.priceCents/100).toFixed(2):'0'}/>
        <Field label={fr?'Devise (3 lettres)':'Currency (3 letters)'} name="currency" required defaultValue={edit?.currency||'EUR'}/>
        <Field label={fr?'Texte du bouton':'Button label'} name="buttonLabel" required defaultValue={edit?.buttonLabel||(fr?'Voir l’article':'View item')}/>
        <Field label={fr?'Lien externe':'External URL'} name="linkUrl" defaultValue={edit?.linkUrl}/>
        <Field label={fr?'Image — URL ou chemin':'Image — URL or path'} name="imageUrl" defaultValue={edit?.imageUrl}/>
        <Field label={fr?'Ordre d’affichage':'Display order'} name="position" type="number" defaultValue={edit?.position??0}/>
      </div>
      <Field label={fr?'Description':'Description'} name="description" multiline rows={3} defaultValue={edit?.description}/>
      <label className="mt-3 flex items-center gap-2 text-sm font-semibold"><input type="checkbox" name="visible" defaultChecked={edit?.visible??true} className="accent-[hsl(var(--primary))]"/>{fr?'Visible dans la boutique publique':'Visible in public store'}</label>
      <button className="mt-4 inline-flex items-center gap-2 rounded-full bg-foreground px-5 py-2.5 text-sm font-bold text-background"><Save size={15}/>{edit?(fr?'Enregistrer l’article':'Save item'):(fr?'Créer l’article':'Create item')}</button>
    </form>
    {loading?<div className="h-36 animate-pulse rounded-2xl bg-muted"/>:items.length===0?<EmptyPanel tx={tx}/>:<div className="divide-y divide-border rounded-2xl border border-border">{items.map(item=><div key={item.id} className="flex flex-wrap items-center justify-between gap-3 p-4"><div><p className="font-bold">{item.title} <span className="mono ml-2 text-xs font-normal">{(item.priceCents/100).toFixed(2)} {item.currency}</span></p><p className="text-xs text-muted-foreground">{item.visible?(fr?'Visible':'Visible'):(fr?'Masqué':'Hidden')} · {item.clicks} {fr?'clics sortants':'outbound clicks'}</p></div><div className="flex gap-2"><button onClick={()=>setEdit(item)} className="rounded-full border border-border p-2" aria-label={`${fr?'Modifier':'Edit'} ${item.title}`}><Pencil size={14}/></button><button onClick={()=>remove(item.id)} className="rounded-full border border-destructive/30 p-2 text-destructive" aria-label={`${fr?'Supprimer':'Delete'} ${item.title}`}><Trash2 size={14}/></button></div></div>)}</div>}
  </div>;
}
function SuggestionManager({lang,items,loading,change,remove}:{lang:Language;items:ImmortalSuggestion[];loading:boolean;change:(id:number,s:'new'|'reviewing'|'accepted'|'declined')=>void;remove:(id:number)=>void}) {
  const fr=lang==='fr';
  const tx=words[lang];
  const statusLabels:Record<ImmortalSuggestion['status'],string>=fr?{new:'Nouvelle',reviewing:'En cours',accepted:'Acceptée',declined:'Refusée'}:{new:'New',reviewing:'Reviewing',accepted:'Accepted',declined:'Declined'};
  return <div>
    <SectionHeading kicker={fr?'COMMUNAUTÉ / BOÎTE DE RÉCEPTION':'COMMUNITY / INBOX'} title={fr?'Suggestions':'Suggestions'} copy={fr?'Consultez les idées, mettez à jour leur statut et gardez le lien avec la communauté.':'Review ideas, update their status, and keep the community in the loop.'}/>
    <div className="mb-4 flex flex-wrap gap-2">{(['new','reviewing','accepted','declined'] as const).map(s=><span key={s} className="rounded-full bg-muted px-3 py-1 text-xs font-bold">{statusLabels[s]}: {items.filter(x=>x.status===s).length}</span>)}</div>
    {loading?<div className="h-40 animate-pulse rounded-2xl bg-muted"/>:items.length===0?<EmptyPanel tx={tx}/>:<div className="space-y-3">{items.map(item=><article key={item.id} className="rounded-2xl border border-border p-4 sm:p-5"><div className="flex flex-wrap items-start justify-between gap-3"><div><p className="text-xs font-semibold text-muted-foreground">{item.discordMinecraft} · {new Date(item.createdAt).toLocaleDateString(fr?'fr-FR':'en-GB')}</p><h3 className="display mt-1 text-xl font-bold">{item.ideaTitle}</h3></div><span className="rounded-full bg-[#f1e2bd] px-3 py-1 text-xs font-bold">{statusLabels[item.status]}</span></div><p className="mt-3 whitespace-pre-wrap text-sm leading-6">{item.ideaDescription}</p><p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-muted-foreground"><strong>{fr?'Utilité':'Why it helps'}:</strong> {item.utility}</p><div className="mt-4 flex flex-wrap gap-2"><select aria-label={`${fr?'Modifier le statut de':'Set status for'} ${item.ideaTitle}`} value={item.status} onChange={e=>change(item.id,e.target.value as 'new'|'reviewing'|'accepted'|'declined')} className="rounded-full border border-input bg-background px-3 py-2 text-xs font-bold">{(['new','reviewing','accepted','declined'] as const).map(s=><option key={s} value={s}>{statusLabels[s]}</option>)}</select><button onClick={()=>remove(item.id)} className="inline-flex items-center gap-1 rounded-full border border-destructive/30 px-3 py-2 text-xs font-bold text-destructive"><Trash2 size={13}/>{tx.delete}</button></div></article>)}</div>}
  </div>;
}
function AccountsManager({lang,users,loading,create,update,remove}:{lang:Language;users:ImmortalUser[];loading:boolean;create:(d:any)=>void;update:(id:number,d:any)=>void;remove:(id:number)=>void}) {
  const fr=lang==='fr';
  const submit=(e:FormEvent<HTMLFormElement>)=>{e.preventDefault();const f=new FormData(e.currentTarget);create({username:String(f.get('username')),password:String(f.get('password')),isAdmin:f.get('isAdmin')==='on'});e.currentTarget.reset();};
  return <div>
    <SectionHeading kicker={fr?'MEMBRES / ACCÈS':'MEMBERS / ACCESS'} title={fr?'Comptes':'Accounts'} copy={fr?'Gérez les pseudos, les droits administrateur et les réinitialisations de mot de passe.':'Manage usernames, administrator access, and password resets.'}/>
    <form onSubmit={submit} className="mb-6 grid gap-3 rounded-2xl bg-[#f0eadf] p-4 sm:grid-cols-[1fr_1fr_auto_auto] sm:items-end">
      <Field label={fr?'Pseudo':'Username'} name="username" required minLength={2} maxLength={24}/>
      <Field label={fr?'Mot de passe temporaire · 4+ caractères':'Temporary password · 4+ characters'} name="password" required minLength={4}/>
      <label className="mb-3 flex items-center gap-2 text-xs font-bold"><input type="checkbox" name="isAdmin" className="accent-[hsl(var(--primary))]"/>{fr?'Administrateur':'Admin'}</label>
      <button className="mb-2 rounded-full bg-foreground px-4 py-2.5 text-sm font-bold text-background">{fr?'Créer':'Create'}</button>
    </form>
    {loading?<div className="h-36 animate-pulse rounded-2xl bg-muted"/>:users.length===0?<EmptyPanel tx={words[lang]}/>:<div className="divide-y divide-border rounded-2xl border border-border">{users.map(user=><div key={user.id} className="flex flex-wrap items-center justify-between gap-3 p-4"><div><p className="font-bold">{user.username}{user.isAdmin&&<Crown className="ml-2 inline text-primary" size={14}/>}</p><p className="text-xs text-muted-foreground">{fr?'Membre depuis':'Member since'} {new Date(user.createdAt).toLocaleDateString(fr?'fr-FR':'en-GB')}</p></div><div className="flex flex-wrap gap-2"><button onClick={()=>{const password=prompt(fr?`Nouveau mot de passe pour ${user.username} (4 caractères minimum)`:`Set a new password for ${user.username} (minimum 4 characters)`);if(password&&password.length>=4)update(user.id,{password});else if(password)alert(fr?'Le mot de passe doit contenir au moins 4 caractères.':'Password must be at least 4 characters.');}} className="rounded-full border border-border px-3 py-2 text-xs font-bold">{fr?'Réinitialiser le mot de passe':'Reset password'}</button><button onClick={()=>update(user.id,{isAdmin:!user.isAdmin})} className="rounded-full border border-border px-3 py-2 text-xs font-bold">{user.isAdmin?(fr?'Retirer les droits admin':'Remove admin'):(fr?'Rendre administrateur':'Make admin')}</button><button onClick={()=>remove(user.id)} className="rounded-full border border-destructive/30 p-2 text-destructive" aria-label={`${fr?'Supprimer':'Delete'} ${user.username}`}><Trash2 size={14}/></button></div></div>)}</div>}
    <p className="mt-4 text-xs leading-5 text-muted-foreground">{fr?'Les mots de passe ne sont jamais affichés. Réinitialisation à partir de 4 caractères. Le premier compte inscrit devient administrateur initial.':'Passwords are never displayed. Resets require at least four characters. The first account registered becomes the initial administrator.'}</p>
  </div>;
}
function SalesManager({items,sales,analytics,loading,lang,record}: {items:ImmortalShopItem[];sales:any[];analytics:any;loading:boolean;lang:Language;record:(d:any)=>void}) {
  const fr = lang === 'fr';
  const submit=(e:FormEvent<HTMLFormElement>)=>{
    e.preventDefault();
    const f=new FormData(e.currentTarget);
    record({shopItemId:Number(f.get('shopItemId')),amountCents:Math.round(Number(f.get('amount'))*100),currency:String(f.get('currency')).toUpperCase(),reference:String(f.get('reference'))});
    e.currentTarget.reset();
  };
  return <div>
    <SectionHeading kicker={fr?'BOUTIQUE / VENTES':'STORE / SALES'} title={fr?'Ventes confirmées':'Confirmed sales'} copy={fr?'Les clics externes ne sont pas des achats. Le graphique compare les clics suivis aux ventes réellement enregistrées.':'External clicks are not purchases. The chart compares tracked clicks with sales actually recorded.'}/>
    <div className="mb-5 grid gap-3 sm:grid-cols-3">
      <Metric label={fr?'Clics sortants (pas des ventes)':'Outbound clicks (not sales)'} value={analytics?.totalClicks??0} icon={ExternalLink}/>
      <Metric label={fr?'Ventes confirmées':'Confirmed sales'} value={analytics?.totalSales??0} icon={Check}/>
      <Metric label={fr?'Revenu enregistré':'Recorded revenue'} value={`${((analytics?.totalRevenueCents??0)/100).toFixed(2)} ${sales[0]?.currency||'EUR'}`} icon={Package}/>
    </div>
    <div className="mb-6 rounded-2xl border border-border bg-background p-4 sm:p-6">
      <h3 className="display mb-1 text-xl font-bold">{fr?'Achats par article':'Purchases by item'}</h3>
      <p className="mb-4 text-xs text-muted-foreground">{fr?'Les ventes apparaissent seulement après confirmation et enregistrement.':'Sales appear only after they are confirmed and recorded.'}</p>
      {analytics?.byItem?.length ? <div className="h-[280px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={analytics.byItem} margin={{top:8,right:12,left:-16,bottom:4}}>
            <CartesianGrid strokeDasharray="3 3" stroke="#ded8cb"/>
            <XAxis dataKey="label" tick={{fontSize:11}} interval={0} angle={-8} textAnchor="end" height={48}/>
            <YAxis allowDecimals={false} tick={{fontSize:11}}/>
            <Tooltip/>
            <Legend/>
            <Bar dataKey="clicks" name={fr?'Clics sortants':'Outbound clicks'} fill="#d4a43e" radius={[5,5,0,0]}/>
            <Bar dataKey="sales" name={fr?'Achats confirmés':'Confirmed purchases'} fill="#df5839" radius={[5,5,0,0]}/>
          </BarChart>
        </ResponsiveContainer>
      </div> : <div className="grid h-40 place-items-center rounded-xl border border-dashed border-border text-sm text-muted-foreground">{fr?'Ajoutez des articles à la boutique pour afficher le graphique.':'Add store items to display the chart.'}</div>}
    </div>
    <form onSubmit={submit} className="mb-6 rounded-2xl bg-[#f0eadf] p-4 sm:p-5">
      <h3 className="display mb-1 text-xl font-bold">{fr?'Ajouter un achat externe confirmé':'Record a confirmed external purchase'}</h3>
      <p className="mb-4 text-xs leading-5 text-muted-foreground">{fr?'Saisissez uniquement un achat réellement confirmé hors du site.':'Only add a purchase that was actually confirmed outside this site.'}</p>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="block text-sm font-semibold">{fr?'Article':'Store item'}<select name="shopItemId" required className="mt-1.5 w-full rounded-xl border border-input bg-background px-4 py-3 text-sm">{items.map(item=><option key={item.id} value={item.id}>{item.title}</option>)}</select></label>
        <Field label={fr?'Montant':'Amount'} name="amount" type="number" required defaultValue="0" min={0} step="0.01"/>
        <Field label={fr?'Devise':'Currency'} name="currency" required defaultValue="EUR"/>
        <Field label={fr?'Référence / note':'Reference / note'} name="reference" maxLength={180} placeholder={fr?'Reçu, date ou note':'Receipt, date, or note'}/>
      </div>
      <button disabled={!items.length} className="mt-4 inline-flex items-center gap-2 rounded-full bg-primary px-5 py-3 font-bold text-primary-foreground disabled:opacity-50"><Plus size={15}/>{fr?'Enregistrer la vente confirmée':'Record confirmed sale'}</button>
    </form>
    <h3 className="display mb-3 text-xl font-bold">{fr?'Ventes enregistrées':'Recorded transactions'}</h3>
    {loading?<div className="h-32 animate-pulse rounded-2xl bg-muted"/>:sales.length===0?<div className="rounded-2xl border border-dashed border-border p-8 text-center text-sm text-muted-foreground">{fr?'Aucune vente enregistrée. Les clics sont affichés séparément.':'No sales recorded. Outbound clicks are shown separately.'}</div>:<div className="divide-y divide-border rounded-2xl border border-border">{sales.map(s=><div key={s.id} className="flex flex-wrap justify-between gap-2 p-4"><div><p className="font-bold">{s.itemTitle}</p><p className="text-xs text-muted-foreground">{s.source} · {s.reference||'—'} · {new Date(s.createdAt).toLocaleString(lang==='fr'?'fr-FR':'en-GB')}</p></div><p className="mono font-bold">{(s.amountCents/100).toFixed(2)} {s.currency}</p></div>)}</div>}
  </div>;
}
function BotEditor({lang,bot,save}:{lang:Language;bot:ImmortalBotConfig|undefined;save:(d:ImmortalBotConfig)=>void}) {
  const fr=lang==='fr';
  const submit=(e:FormEvent<HTMLFormElement>)=>{e.preventDefault();const f=new FormData(e.currentTarget);save({botName:String(f.get('botName')),serverId:String(f.get('serverId')),dashboardUrl:String(f.get('dashboardUrl')),notes:String(f.get('notes'))});};
  return <div>
    <SectionHeading kicker={fr?'OUTILS COMMUNAUTAIRES / RÉFÉRENCE':'COMMUNITY TOOLS / REFERENCE'} title={fr?'Lien et informations du bot':'Bot links & details'} copy={fr?'Enregistrez le nom public du bot et le lien vers son tableau de bord.':'Manage the bot’s public identity and dashboard link.'}/>
    <div className="mb-5 rounded-2xl border border-[#e7d49f] bg-[#f6eccf] p-4 text-sm leading-6 text-foreground/80"><Zap className="mr-2 inline text-primary" size={16}/>{fr?'Configuration de référence uniquement : ce site ne se connecte pas à l’API Discord et ne contrôle pas le bot.':'Reference configuration only: this site does not access the Discord bot API or control bot behavior.'}</div>
    <form onSubmit={submit} className="max-w-2xl space-y-4">
      <Field label={fr?'Nom affiché du bot':'Bot display name'} name="botName" defaultValue={bot?.botName}/>
      <Field label={fr?'Identifiant du serveur Discord':'Discord server ID'} name="serverId" defaultValue={bot?.serverId}/>
      <Field label={fr?'Lien du tableau de bord externe':'External dashboard URL'} name="dashboardUrl" defaultValue={bot?.dashboardUrl}/>
      <Field label={fr?'Notes administrateur':'Admin notes'} name="notes" multiline rows={4} defaultValue={bot?.notes}/>
      <button className="inline-flex items-center gap-2 rounded-full bg-primary px-5 py-3 font-bold text-primary-foreground"><Save size={16}/>{fr?'Enregistrer le lien du bot':'Save bot reference'}</button>
      {bot?.dashboardUrl&&<a href={bot.dashboardUrl} target="_blank" rel="noreferrer" className="ml-3 inline-flex items-center gap-2 text-sm font-bold text-primary">{fr?'Ouvrir le tableau de bord':'Open dashboard'}<ExternalLink size={14}/></a>}
    </form>
  </div>;
}
function NotFound({tx}:{tx:UiText}){return <div className="py-20 text-center"><p className="mono mb-3 text-xs text-primary">404 / IMMORTAL REVIVAL</p><h1 className="display text-5xl font-bold">{tx.pageNotFound}</h1><p className="mt-3 text-muted-foreground">{tx.noRecords}</p><Link href="/" className="mt-6 inline-flex rounded-full bg-primary px-5 py-3 font-bold text-primary-foreground">{tx.home}</Link></div>}
function App(){return <QueryClientProvider client={queryClient}><WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/,'')}><AppInner/></WouterRouter></QueryClientProvider>}
export default App;
