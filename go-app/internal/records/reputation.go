package records

import (
	"context"
	"database/sql"
	"math"
)

func SaveReputation(ctx context.Context, tx *sql.Tx, id int64, ip, action string) error {
	var attack, blocked, challenge, total int64
	err := tx.QueryRowContext(ctx, `INSERT INTO ip_reputation_ipreputation (
		ip_address,domain_id,attack_count,blocked_count,challenge_count,total_request,
		reputation_score,trust_score,is_blacklisted,first_seen,last_seen,created_at,updated_at
	) VALUES ($1,$2,($3='attack')::int,($3='blocked')::int,($3='challenge')::int,1,50,50,false,now(),now(),now(),now())
	ON CONFLICT (ip_address,domain_id) DO UPDATE SET
		attack_count=ip_reputation_ipreputation.attack_count+EXCLUDED.attack_count,
		blocked_count=ip_reputation_ipreputation.blocked_count+EXCLUDED.blocked_count,
		challenge_count=ip_reputation_ipreputation.challenge_count+EXCLUDED.challenge_count,
		total_request=ip_reputation_ipreputation.total_request+1
	RETURNING attack_count,blocked_count,challenge_count,total_request`, ip, id, action).Scan(&attack, &blocked, &challenge, &total)
	if err != nil {
		return err
	}
	n := float64(total)
	score := 50 + float64(max(0, total-attack-blocked-challenge))/n*20 -
		float64(attack)/n*50 - float64(blocked)/n*30 - float64(challenge)/n*10
	score = max(0, min(100, score))
	reputation := int(math.RoundToEven(score))
	_, err = tx.ExecContext(ctx, `UPDATE ip_reputation_ipreputation SET
		reputation_score=$3,trust_score=$4,is_blacklisted=$5,last_seen=now(),updated_at=now()
		WHERE ip_address=$1 AND domain_id=$2`, ip, id, reputation, math.RoundToEven(score*100)/100, reputation <= 10)
	return err
}
