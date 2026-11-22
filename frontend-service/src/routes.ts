import React from "react";
import { Navigate } from "react-router-dom";
import type { RouteType } from "./common/types/types";
import PrivateRoute from "@/components/PrivateRoute";

// auth pages

const Login = React.lazy(() => import("@/pages/auth/Login"));
const Register = React.lazy(() => import("@/pages/auth/Register"));
const EmailVerify = React.lazy(() => import("@/pages/auth/EmailCodeVerify"));
const ForgotPassword = React.lazy(() => import("@/pages/auth/ForgotPassword"));
const TwoFactorVerify = React.lazy(
  () => import("@/pages/auth/TwoFactorVerify"),
);
const ResetPassword = React.lazy(() => import("@/pages/auth/ResetPassword"));

// Dashboard Pages
const DomainDashboard = React.lazy(
  () => import("@/pages/dashboard/domain-dashboard"),
);

const HOME = React.lazy(() => import("@/pages/dashboard/index"));
const Setting = React.lazy(() => import("@/pages/setting/Setting"));

// Domains
const Domains = React.lazy(() => import("@/pages/domain/Manage"));
const CreateDomain = React.lazy(() => import("@/pages/domain/Create"));
const EditDomain = React.lazy(() => import("@/pages/domain/Edit"));

// Audit
const Audit = React.lazy(() => import("@/pages/audit/Audit"));

// RuleGroups
const RuleGroup = React.lazy(
  () => import("@/pages/rule-engine/rule-group/Manage"),
);
const RuleGroupCreate = React.lazy(
  () => import("@/pages/rule-engine/rule-group/Create"),
);
const RuleGroupEdit = React.lazy(
  () => import("@/pages/rule-engine/rule-group/Edit"),
);

// Rule
const Rule = React.lazy(() => import("@/pages/rule-engine/rule/Manage"));
const RuleCreate = React.lazy(() => import("@/pages/rule-engine/rule/Create"));
const RuleEdit = React.lazy(() => import("@/pages/rule-engine/rule/Edit"));

// Admin
const Admin = React.lazy(() => import("@/pages/admins/Manage"));
const AdminCreate = React.lazy(() => import("@/pages/admins/Create"));
const AdminEdit = React.lazy(() => import("@/pages/admins/Edit"));

// user
const User = React.lazy(() => import("@/pages/users/Manage"));
const UserCreate = React.lazy(() => import("@/pages/users/Create"));
const UserEdit = React.lazy(() => import("@/pages/users/Edit"));

// API Keys
// user
const APIKey = React.lazy(() => import("@/pages/api-key/Manage"));
const APIKeyCreate = React.lazy(() => import("@/pages/api-key/Create"));
const APIKeyEdit = React.lazy(() => import("@/pages/api-key/Edit"));
const APIKeyDetails = React.lazy(() => import("@/pages/api-key/Details"));

// Alert
const Alert = React.lazy(() => import("@/pages/alert/Manage"));
const AlertDetails = React.lazy(() => import("@/pages/alert/Details"));

// Noitfications

const Notification = React.lazy(() => import("@/pages/notifications/Manage"));
const NotificationDetail = React.lazy(
  () => import("@/pages/notifications/Deatils"),
);

// Challenges
const Challenge = React.lazy(() => import("@/pages/challenge/Manage"));
const ChallengeDetail = React.lazy(() => import("@/pages/challenge/Details"));

// logs
const Logs = React.lazy(() => import("@/pages/domain-logs/Manage"));
const LogDetail = React.lazy(() => import("@/pages/domain-logs/Details"));

// geo ips
const GEOIP = React.lazy(() => import("@/pages/geo-ip/Manage"));
const GEOIPDetail = React.lazy(() => import("@/pages/geo-ip/Details"));

// Domain Policies
const DomainRules = React.lazy(() => import("@/pages/domain/DomainRules"));
const EditPolicies = React.lazy(() => import("@/pages/domain-policies/Edit"));

// Incidents
const Incident = React.lazy(() => import("@/pages/Incidents/Manage"));
const IncidentDetail = React.lazy(() => import("@/pages/Incidents/Details"));

// Threat Intelligence

const ThreatIntelligence = React.lazy(
  () => import("@/pages/ThreatIntelligence/Manage"),
);

// IP Adress
const TemporaryBans = React.lazy(() => import("@/pages/ips/TemporaryBans"));
const IPAdress = React.lazy(() => import("@/pages/ips/Manage"));
const IPAdressCreate = React.lazy(() => import("@/pages/ips/Create"));
const IPAdressEdit = React.lazy(() => import("@/pages/ips/Edit"));

// rate limit
const RateLimit = React.lazy(
  () => import("@/pages/rate-limit/rate-limit/Manage"),
);
const RateLimitCreate = React.lazy(
  () => import("@/pages/rate-limit/rate-limit/Create"),
);
const RateLimitEdit = React.lazy(
  () => import("@/pages/rate-limit/rate-limit/Edit"),
);

// RateLimitViolations
const RateLimitViolations = React.lazy(
  () => import("@/pages/rate-limit/rate-limit-violations/Manage"),
);
const RateLimitViolationsCreate = React.lazy(
  () => import("@/pages/rate-limit/rate-limit-violations/Create"),
);
const RateLimitViolationsEdit = React.lazy(
  () => import("@/pages/rate-limit/rate-limit-violations/Edit"),
);

// Train

const LegacyModels = () => React.createElement(Navigate, { to: "/models", replace: true });
const TrainModel = React.lazy(() => import("@/pages/train/Manage"));

// admin dashboard

const AdminDashboard = React.lazy(
  () => import("@/pages/dashboard/admin-dasboard"),
);

//

const IpReputaton = React.lazy(() => import("@/pages/IPReputation/Manage"));
const IpReputatonDetail = React.lazy(
  () => import("@/pages/IPReputation/Details"),
);

const routes: Array<RouteType> = [
  // ==========================================================================
  // AUTHENTICATION
  // ==========================================================================

  {
    name: "Login",
    path: "/login",
    middlwarers: [],
    element: Login,
    exact: false,
    index: false,
  },

  {
    name: "Register",
    path: "/register",
    middlwarers: [],
    element: Register,
    exact: false,
    index: false,
  },

  {
    name: "Email Verify",
    path: "/email-verify",
    middlwarers: [],
    element: EmailVerify,
    exact: false,
    index: false,
  },

  {
    name: "Forgot Password",
    path: "/forgot-password",
    middlwarers: [],
    element: ForgotPassword,
    exact: false,
    index: false,
  },

  {
    name: "Two Factor Verify",
    path: "/twofactor-verify",
    middlwarers: [],
    element: TwoFactorVerify,
    exact: false,
    index: false,
  },

  {
    name: "Reset Password",
    path: "/reset-password",
    middlwarers: [],
    element: ResetPassword,
    exact: false,
    index: false,
  },

  // ==========================================================================
  // DASHBOARD
  // ==========================================================================

  {
    name: "Home",
    path: "/",
    middlwarers: [PrivateRoute],
    element: HOME,
    exact: true,
    index: true,
    guard: "USER",
  },
  {
    name: "Overview",
    path: "/admin-dashboard",
    middlwarers: [PrivateRoute],
    element: AdminDashboard,
    exact: false,
    index: false,
    guard: "ADMIN",
  },

  {
    name: "Profile",
    path: "/profile",
    middlwarers: [PrivateRoute],
    element: Setting,
    exact: false,
    index: false,
  },

  // IP Reputation

  {
    name: "IP Reputation",
    path: "/ip-reputation",
    middlwarers: [PrivateRoute],
    element: IpReputaton,
    exact: false,
    index: false,
  },

  {
    name: "IP Reputation Details",
    path: "/ip-reputation/details/:id",
    middlwarers: [PrivateRoute],
    element: IpReputatonDetail,
    exact: false,
    index: false,
  },

  // ==========================================================================
  // DOMAINS
  // ==========================================================================

  {
    name: "Domains",
    path: "/domains",
    middlwarers: [PrivateRoute],
    element: Domains,
    exact: false,
    index: false,
  },

  {
    name: "Create Domain",
    path: "/domains/create",
    middlwarers: [PrivateRoute],
    element: CreateDomain,
    exact: false,
    index: false,
  },

  {
    name: "Edit Domain",
    path: "/domains/edit/:domainId",
    middlwarers: [PrivateRoute],
    element: EditDomain,
    exact: false,
    index: false,
  },

  {
    name: "Domain Dashboard",
    path: "/domains/:domainId/dashboard",
    middlwarers: [PrivateRoute],
    element: DomainDashboard,
    exact: false,
    index: false,
  },

  // ==========================================================================
  // DOMAIN POLICIES
  // ==========================================================================

  {
    name: "Security rules",
    path: "/domains/:domainId/security-rules",
    middlwarers: [PrivateRoute],
    element: DomainRules,
  },

  {
    name: "Domain Policies",
    path: "/domains/:domainId/policies",
    middlwarers: [PrivateRoute],
    element: EditPolicies,
    exact: false,
    index: false,
  },

  // ==========================================================================
  // DOMAIN RULE GROUPS
  // ==========================================================================

  {
    name: "Rule Groups",
    path: "/rule-groups",
    middlwarers: [PrivateRoute],
    element: RuleGroup,
    exact: false,
    index: false,
    guard: "ADMIN",
  },

  {
    name: "Create Rule Group",
    path: "/rule-groups/create",
    middlwarers: [PrivateRoute],
    element: RuleGroupCreate,
    exact: false,
    index: false,
    guard: "ADMIN",
  },

  {
    name: "Edit Rule Group",
    path: "/rule-groups/edit/:id",
    middlwarers: [PrivateRoute],
    element: RuleGroupEdit,
    exact: false,
    index: false,
    guard: "ADMIN",
  },

  // ==========================================================================
  // DOMAIN RULES
  // ==========================================================================

  {
    name: "Rules",
    path: "/rules",
    middlwarers: [PrivateRoute],
    element: Rule,
    exact: false,
    index: false,
    guard: "ADMIN",
  },

  {
    name: "Create Rule",
    path: "/rules/create",
    middlwarers: [PrivateRoute],
    element: RuleCreate,
    exact: false,
    index: false,
    guard: "ADMIN",
  },

  {
    name: "Edit Rule",
    path: "/rules/edit/:id",
    middlwarers: [PrivateRoute],
    element: RuleEdit,
    exact: false,
    index: false,
    guard: "ADMIN",
  },

  // ==========================================================================
  // DOMAIN IP ADDRESSES
  // ==========================================================================

  {
    name: "Temporary bans",
    path: "/domains/:domainId/temporary-bans",
    middlwarers: [PrivateRoute],
    element: TemporaryBans,
  },

  {
    name: "IP reputation",
    path: "/domains/:domainId/ip-reputation",
    middlwarers: [PrivateRoute],
    element: IpReputaton,
  },
  {
    name: "IP reputation details",
    path: "/domains/:domainId/ip-reputation/details/:id",
    middlwarers: [PrivateRoute],
    element: IpReputatonDetail,
  },
  {
    name: "IP geolocation",
    path: "/domains/:domainId/geo-ips/:id",
    middlwarers: [PrivateRoute],
    element: GEOIPDetail,
  },
  {
    name: "IP Addresses",
    path: "/domains/:domainId/ip-addresses",
    middlwarers: [PrivateRoute],
    element: IPAdress,
    exact: false,
    index: false,
  },

  {
    name: "Create IP Address",
    path: "/domains/:domainId/ip-addresses/create",
    middlwarers: [PrivateRoute],
    element: IPAdressCreate,
    exact: false,
    index: false,
  },

  {
    name: "Edit IP Address",
    path: "/domains/:domainId/ip-addresses/edit/:id",
    middlwarers: [PrivateRoute],
    element: IPAdressEdit,
    exact: false,
    index: false,
  },

  // ==========================================================================
  // DOMAIN RATE LIMIT
  // ==========================================================================

  {
    name: "Rate Limit",
    path: "/domains/:domainId/rate-limit",
    middlwarers: [PrivateRoute],
    element: RateLimit,
    exact: false,
    index: false,
  },

  {
    name: "Create Rate Limit",
    path: "/domains/:domainId/rate-limit/create",
    middlwarers: [PrivateRoute],
    element: RateLimitCreate,
    exact: false,
    index: false,
  },

  {
    name: "Edit Rate Limit",
    path: "/domains/:domainId/rate-limit/edit/:id",
    middlwarers: [PrivateRoute],
    element: RateLimitEdit,
    exact: false,
    index: false,
  },

  // ==========================================================================
  // DOMAIN RATE LIMIT VIOLATIONS
  // ==========================================================================

  {
    name: "Rate Limit Violations",
    path: "/domains/:domainId/rate-limit-violations",
    middlwarers: [PrivateRoute],
    element: RateLimitViolations,
    exact: false,
    index: false,
  },

  {
    name: "Create Rate Limit Violation",
    path: "/domains/:domainId/rate-limit-violations/create",
    middlwarers: [PrivateRoute],
    element: RateLimitViolationsCreate,
    exact: false,
    index: false,
  },

  {
    name: "Edit Rate Limit Violation",
    path: "/domains/:domainId/rate-limit-violations/edit/:id",
    middlwarers: [PrivateRoute],
    element: RateLimitViolationsEdit,
    exact: false,
    index: false,
  },

  // ==========================================================================
  // DOMAIN CHALLENGES
  // ==========================================================================

  {
    name: "Challenges",
    path: "/domains/:domainId/challenges",
    middlwarers: [PrivateRoute],
    element: Challenge,
    exact: false,
    index: false,
  },

  {
    name: "Challenge Detail",
    path: "/domains/:domainId/challenges/:id",
    middlwarers: [PrivateRoute],
    element: ChallengeDetail,
    exact: false,
    index: false,
  },

  // ==========================================================================
  // DOMAIN INCIDENTS
  // ==========================================================================

  {
    name: "Incidents",
    path: "/domains/:domainId/incidents",
    middlwarers: [PrivateRoute],
    element: Incident,
    exact: false,
    index: false,
  },

  {
    name: "Incident Detail",
    path: "/domains/:domainId/incidents/:id",
    middlwarers: [PrivateRoute],
    element: IncidentDetail,
    exact: false,
    index: false,
  },

  // ==========================================================================
  // DOMAIN LOGS
  // ==========================================================================

  {
    name: "Logs",
    path: "/domains/:domainId/logs",
    middlwarers: [PrivateRoute],
    element: Logs,
    exact: false,
    index: false,
  },

  {
    name: "Log Detail",
    path: "/domains/:domainId/logs/:id",
    middlwarers: [PrivateRoute],
    element: LogDetail,
    exact: false,
    index: false,
  },

  // ==========================================================================
  // AUDITS
  // ==========================================================================

  {
    name: "Audits",
    path: "/audits",
    middlwarers: [PrivateRoute],
    element: Audit,
    exact: false,
    index: false,
  },

  // ==========================================================================
  // ALERTS
  // ==========================================================================

  {
    name: "Alerts",
    path: "/alerts",
    middlwarers: [PrivateRoute],
    element: Alert,
    exact: false,
    index: false,
  },

  {
    name: "Alert Detail",
    path: "/alerts/:id",
    middlwarers: [PrivateRoute],
    element: AlertDetails,
    exact: false,
    index: false,
  },

  // ==========================================================================
  // NOTIFICATIONS
  // ==========================================================================

  {
    name: "Notifications",
    path: "/notifications",
    middlwarers: [PrivateRoute],
    element: Notification,
    exact: false,
    index: false,
  },

  {
    name: "Notification Detail",
    path: "/notifications/:id",
    middlwarers: [PrivateRoute],
    element: NotificationDetail,
    exact: false,
    index: false,
  },

  // ==========================================================================
  // GEO IP
  // ==========================================================================

  {
    name: "GEO IP",
    path: "/geo-ips",
    middlwarers: [PrivateRoute],
    element: GEOIP,
    exact: false,
    index: false,
  },

  {
    name: "GEO IP Detail",
    path: "/geo-ips/:id",
    middlwarers: [PrivateRoute],
    element: GEOIPDetail,
    exact: false,
    index: false,
  },

  // ==========================================================================
  // INCIDENTS
  // ==========================================================================

  {
    name: "Global Incidents",
    path: "/incidents",
    middlwarers: [PrivateRoute],
    element: Incident,
    exact: false,
    index: false,
  },

  {
    name: "Global Incident Detail",
    path: "/incidents/:id",
    middlwarers: [PrivateRoute],
    element: IncidentDetail,
    exact: false,
    index: false,
  },

  // ==========================================================================
  // THREAT INTELLIGENCE
  // ==========================================================================

  {
    name: "Threat Intelligence",
    path: "/threat-intelligence",
    middlwarers: [PrivateRoute],
    element: ThreatIntelligence,
    guard: "ADMIN",
    exact: false,
    index: false,
  },

  // ==========================================================================
  // API KEYS
  // ==========================================================================

  {
    name: "API Keys",
    path: "/api-keys",
    middlwarers: [PrivateRoute],
    element: APIKey,
    exact: false,
    index: false,
  },

  {
    name: "Create API Key",
    path: "/api-key/create",
    middlwarers: [PrivateRoute],
    element: APIKeyCreate,
    exact: false,
    index: false,
  },

  {
    name: "Edit API Key",
    path: "/api-key/edit/:id",
    middlwarers: [PrivateRoute],
    element: APIKeyEdit,
    exact: false,
    index: false,
  },

  {
    name: "API Key Details",
    path: "/api-key/details/:id",
    middlwarers: [PrivateRoute],
    element: APIKeyDetails,
    exact: false,
    index: false,
  },

  // ==========================================================================
  // ADMIN
  // ==========================================================================

  {
    name: "Admins",
    path: "/admins",
    middlwarers: [PrivateRoute],
    element: Admin,
    exact: false,
    index: false,
    guard: "ADMIN",
  },

  {
    name: "Create Admin",
    path: "/admin/create",
    middlwarers: [PrivateRoute],
    element: AdminCreate,
    exact: false,
    index: false,
    guard: "ADMIN",
  },

  {
    name: "Edit Admin",
    path: "/admin/edit/:id",
    middlwarers: [PrivateRoute],
    element: AdminEdit,
    exact: false,
    index: false,
    guard: "ADMIN",
  },

  // ==========================================================================
  // USERS
  // ==========================================================================

  {
    name: "Users",
    path: "/users",
    middlwarers: [PrivateRoute],
    element: User,
    exact: false,
    index: false,
    guard: "ADMIN",
  },

  {
    name: "Create User",
    path: "/user/create",
    middlwarers: [PrivateRoute],
    element: UserCreate,
    exact: false,
    index: false,
    guard: "ADMIN",
  },

  {
    name: "Edit User",
    path: "/user/edit/:id",
    middlwarers: [PrivateRoute],
    element: UserEdit,
    exact: false,
    index: false,
    guard: "ADMIN",
  },

  // Train Model

  {
    name: "Models",
    path: "/models",
    middlwarers: [PrivateRoute],
    element: TrainModel,
    exact: false,
    index: false,
    guard: "ADMIN",
  },
  {
    name: "Models",
    path: "/training",
    middlwarers: [PrivateRoute],
    element: LegacyModels,
    guard: "ADMIN",
  },
];

export default routes;
