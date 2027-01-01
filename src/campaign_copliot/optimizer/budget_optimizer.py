def bounded_knapsack(creators, budget):
    n = len(creators)

    dp = [[0] * (budget + 1) for _ in range(n + 1)]

    # DP calculation
    for i in range(1, n + 1):
        cost = creators[i - 1]["cost_per_post"]
        views = creators[i - 1]["p50"]
        limit = creators[i - 1]["max_posts"]

        for w in range(budget + 1):
            for k in range(min(limit, w // cost) + 1):
                dp[i][w] = max(
                    dp[i][w],
                    dp[i - 1][w - k * cost] + k * views
                )

    # DP reconstruction
    allocation = [0] * n
    w = budget

    for i in range(n, 0, -1):
        cost = creators[i - 1]["cost_per_post"]
        views = creators[i - 1]["p50"]
        limit = creators[i - 1]["max_posts"]

        for k in range(min(limit, w // cost) + 1):
            if dp[i][w] == dp[i - 1][w - k * cost] + k * views:
                allocation[i - 1] = k
                w -= k * cost
                break

    return dp[n][budget], allocation


creators = [
    {"cost_per_post": 10, "p50": 50, "max_posts": 3},
    {"cost_per_post": 20, "p50": 80, "max_posts": 2},
    {"cost_per_post": 5, "p50": 15, "max_posts": 2}
]

views, allocation = bounded_knapsack(creators, 30)

print("Maximum views:", views)
print("Post allocation:", allocation)