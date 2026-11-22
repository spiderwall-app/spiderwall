//go:build modsecurity && cgo

#include <cstdio>
#include <cstdint>
#include <modsecurity/modsecurity.h>
#include <modsecurity/rules_set.h>
#include <modsecurity/transaction.h>
#include <modsecurity/rule_message.h>

// The connector reports only numeric rule IDs. Native log messages may
// contain request or response payloads.
static void ignore_rule_message(void *, const void *) {}

extern "C" void spiderwall_set_mode(modsecurity::ModSecurity *engine,
                                     modsecurity::RulesSet *rules, int detect) {
    engine->setServerLogCb(ignore_rule_message);
    rules->m_secRuleEngine = detect
        ? modsecurity::RulesSetProperties::DetectionOnlyRuleEngine
        : modsecurity::RulesSetProperties::EnabledRuleEngine;
}

template <typename Message>
static auto rule_id(const Message &message, int) -> decltype(message.m_ruleId) {
    return message.m_ruleId;
}

template <typename Message>
static auto rule_id(const Message &message, long) -> decltype(message.m_rule.m_ruleId) {
    return message.m_rule.m_ruleId;
}

extern "C" void spiderwall_rule_ids(modsecurity::Transaction *transaction,
                                    char *dest, size_t size) {
    size_t written = 0;
    if (size == 0) return;
    dest[0] = '\0';
    for (const auto &message : transaction->m_rulesMessages) {
        int next = std::snprintf(dest + written, size - written,
                                 "%s%lld", written ? "," : "",
                                 static_cast<long long>(rule_id(message, 0)));
        if (next < 0 || static_cast<size_t>(next) >= size - written) {
            dest[written] = '\0';
            return;
        }
        written += static_cast<size_t>(next);
    }
}
