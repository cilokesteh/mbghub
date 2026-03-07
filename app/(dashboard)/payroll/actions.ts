"use server"

import { createClient } from "@/lib/supabase/server"

export type PayrollRecord = {
    profile_id: string
    full_name: string
    account_no: string | null
    daily_salary: number
    total_work_hours: number
    total_wages: number
    days_worked: number
    average_daily_hours: number
    underwork_flag: boolean
    overwork_flag: boolean
    role: string
}

export async function getPayrollForBranch(page: number = 1, limit: number = 10, startDate?: string, endDate?: string) {
    const supabase = await createClient()

    try {
        const { data: { user }, error: authError } = await supabase.auth.getUser()
        if (authError || !user) {
            return { error: "Unauthorized", success: false }
        }

        const { data: branchUser, error: branchUserError } = await supabase
            .from('branch_users')
            .select('branch_id')
            .eq('user_id', user.id)
            .single()

        if (branchUserError || !branchUser?.branch_id) {
            return { error: "User is not associated with a branch", success: false }
        }

        const branchId = branchUser.branch_id

        // Default to current month if dates not provided
        const now = new Date()
        const start = startDate || new Date(now.getFullYear(), now.getMonth(), 1).toISOString().split('T')[0]
        const end = endDate || new Date(now.getFullYear(), now.getMonth() + 1, 0).toISOString().split('T')[0]

        // Calculate pagination range
        const from = (page - 1) * limit
        const to = from + limit - 1

        // Fetch branch employees and their salaries
        const { data: profilesData, error: profilesError, count } = await supabase
            .from('profiles')
            .select(`
                id,
                full_name,
                branch_users!inner(branch_id, role),
                employee_profiles(daily_salary, account_no)
            `, { count: 'exact' })
            .eq('branch_users.branch_id', branchId)
            .range(from, to)

        if (profilesError) throw profilesError

        // Fetch attendances for these employees in the date range
        const profileIds = profilesData.map(p => p.id)

        if (profileIds.length === 0) return { success: true, data: [] }

        const { data: attendancesData, error: attendancesError } = await supabase
            .from('attendances')
            .select('profile_id, work_hours')
            .eq('branch_id', branchId)
            .gte('date', start)
            .lte('date', end)
            .in('profile_id', profileIds)
            .not('work_hours', 'is', null)

        if (attendancesError) throw attendancesError

        // Aggregate Data
        const payrollData: PayrollRecord[] = profilesData.map(profile => {
            const empProfile: any = Array.isArray(profile.employee_profiles)
                ? profile.employee_profiles[0]
                : profile.employee_profiles;
            const dailySalary = empProfile?.daily_salary || 0
            const hourlyRate = dailySalary / 8

            const userAttendances = attendancesData.filter(a => a.profile_id === profile.id)
            const daysWorked = userAttendances.length

            const totalWorkHours = userAttendances.reduce((sum, a) => sum + Number(a.work_hours || 0), 0)

            const totalWages = totalWorkHours * hourlyRate

            const averageDailyHours = daysWorked > 0 ? totalWorkHours / daysWorked : 0

            // Flags based on average daily hours. E.g., < 7.5 is underwork, > 8.5 is overwork.
            const underworkFlag = daysWorked > 0 && averageDailyHours < 8
            const overworkFlag = averageDailyHours > 8

            // Assume each user has exactly 1 branch_users matching this branch
            const branchUserRoles = Array.isArray(profile.branch_users) ? profile.branch_users : [profile.branch_users];
            const role = branchUserRoles[0]?.role || 'Staff'

            return {
                profile_id: profile.id,
                full_name: profile.full_name || 'Unknown',
                account_no: empProfile?.account_no || null,
                daily_salary: dailySalary,
                total_work_hours: Number(totalWorkHours.toFixed(2)),
                total_wages: Number(totalWages.toFixed(2)),
                days_worked: daysWorked,
                average_daily_hours: Number(averageDailyHours.toFixed(2)),
                underwork_flag: underworkFlag,
                overwork_flag: overworkFlag,
                role: String(role)
            }
        })

        return { success: true, data: payrollData, count }

    } catch (error: any) {
        console.error("Error fetching payroll:", error)
        return { error: error.message || "Failed to fetch payroll data", success: false }
    }
}

export async function upsertEmployeeProfile(profileId: string, dailySalary: number, accountNo: string | null) {
    const supabase = await createClient()

    try {
        const { error } = await supabase
            .from('employee_profiles')
            .upsert(
                {
                    profile_id: profileId,
                    daily_salary: dailySalary,
                    account_no: accountNo,
                    updated_at: new Date().toISOString()
                },
                { onConflict: 'profile_id' }
            )

        if (error) throw error

        return { success: true }
    } catch (error: any) {
        console.error("Error upserting employee profile:", error)
        return { error: error.message || "Failed to update employee profile", success: false }
    }
}
