
const cardClass =
  "rounded-2xl border border-[#e5ddd2] bg-white p-5 dark:border-[#494137] dark:bg-[#29251f]";

const mutedClass = "text-sm text-[#81766b] dark:text-[#b8aa99]";

function MetricCard({ title, value, description }) {
  return (
    <div className={cardClass}>
      <p className={mutedClass}>{title}</p>
      <p className="mt-2 text-3xl font-bold text-[#352b23] dark:text-[#f3eadf]">
        {value}
      </p>
      <p className={`mt-1 text-xs ${mutedClass}`}>{description}</p>
    </div>
  );
}

export default function ChiefCookOverview({
  cooks = [],
  recipes = [],
  assignments = [],
  reports = [],
  loading = false,
}) {
  const activeAssignments = assignments.filter(
    (item) => item.status !== "cancelled"
  );

  const pendingRequests = reports.filter(
    (item) => item.status === "pending"
  );

  const completedAssignments = assignments.filter(
    (item) => item.status === "completed"
  );

  const assignmentsToday = activeAssignments.filter((item) => {
    const today = new Date();
    const localDate = [
      today.getFullYear(),
      String(today.getMonth() + 1).padStart(2, "0"),
      String(today.getDate()).padStart(2, "0"),
    ].join("-");

    return item.assignmentDate === localDate;
  });

  const recentAssignments = [...activeAssignments]
    .sort((a, b) => {
      const aDate = a.assignmentDate || "";
      const bDate = b.assignmentDate || "";
      return bDate.localeCompare(aDate);
    })
    .slice(0, 6);

  if (loading) {
    return (
      <div className={cardClass}>
        <p className={mutedClass}>Loading kitchen overview...</p>
      </div>
    );
  }

  return (
    <section className="space-y-5">
      <div>
        <h2 className="text-lg font-bold text-[#352b23] dark:text-[#f3eadf]">
          Kitchen Operations Overview
        </h2>
        <p className={mutedClass}>
          A quick view of the kitchen team, recipe library and daily work.
        </p>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <MetricCard
          title="Approved Cooks"
          value={cooks.length}
          description="Available kitchen team members"
        />
        <MetricCard
          title="Published Recipes"
          value={recipes.length}
          description="Recipes available to the team"
        />
        <MetricCard
          title="Today's Assignments"
          value={assignmentsToday.length}
          description="Active tasks scheduled for today"
        />
        <MetricCard
          title="Pending Meal Requests"
          value={pendingRequests.length}
          description="Awaiting review and Manager decision"
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className={cardClass}>
          <div className="flex items-center justify-between gap-3">
            <h3 className="font-bold text-[#352b23] dark:text-[#f3eadf]">
              Recent Recipe Assignments
            </h3>
            <span className="rounded-full bg-[#eee3d6] px-3 py-1 text-xs font-semibold text-[#654a34] dark:bg-[#45382d] dark:text-[#f0d8bd]">
              {activeAssignments.length} active
            </span>
          </div>

          <div className="mt-4 space-y-3">
            {recentAssignments.length === 0 ? (
              <p className={mutedClass}>No recipe assignments yet.</p>
            ) : (
              recentAssignments.map((assignment) => (
                <div
                  key={assignment.id}
                  className="flex items-start justify-between gap-3 border-b border-[#eee7df] pb-3 last:border-0 last:pb-0 dark:border-[#494137]"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-[#352b23] dark:text-[#f3eadf]">
                      {assignment.recipeTitle || "Recipe"}
                    </p>
                    <p className={mutedClass}>
                      {assignment.cookName || "Cook"} ·{" "}
                      {assignment.shift || "No shift"}
                    </p>
                  </div>
                  <span className="shrink-0 text-xs text-[#81766b] dark:text-[#b8aa99]">
                    {assignment.assignmentDate || "No date"}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>

        <div className={cardClass}>
          <div className="flex items-center justify-between gap-3">
            <h3 className="font-bold text-[#352b23] dark:text-[#f3eadf]">
              Meal Demand Follow-up
            </h3>
            <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-800 dark:bg-amber-900/30 dark:text-amber-300">
              {pendingRequests.length} pending
            </span>
          </div>

          <div className="mt-4 space-y-3">
            {pendingRequests.length === 0 ? (
              <p className={mutedClass}>No pending meal requests.</p>
            ) : (
              pendingRequests.slice(0, 6).map((report) => (
                <div
                  key={report.id}
                  className="border-b border-[#eee7df] pb-3 last:border-0 last:pb-0 dark:border-[#494137]"
                >
                  <p className="text-sm font-semibold text-[#352b23] dark:text-[#f3eadf]">
                    {report.mealName || "Meal request"}
                  </p>
                  <p className={mutedClass}>
                    {report.cookName || "Cook"} ·{" "}
                    {report.portionsRequested || 0} portions
                  </p>
                  <p className="mt-1 text-xs text-amber-700 dark:text-amber-300">
                    Awaiting Manager decision
                  </p>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      <div className={cardClass}>
        <h3 className="font-bold text-[#352b23] dark:text-[#f3eadf]">
          Team Activity
        </h3>
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          <div className="rounded-xl bg-[#f7f3ed] p-3 dark:bg-[#211e1a]">
            <p className={mutedClass}>Completed assignments</p>
            <p className="mt-1 text-xl font-bold text-[#352b23] dark:text-[#f3eadf]">
              {completedAssignments.length}
            </p>
          </div>
          <div className="rounded-xl bg-[#f7f3ed] p-3 dark:bg-[#211e1a]">
            <p className={mutedClass}>Active assignments</p>
            <p className="mt-1 text-xl font-bold text-[#352b23] dark:text-[#f3eadf]">
              {activeAssignments.length}
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
