'use client'

import React, { useState, useEffect } from 'react'
import { 
  Coins, 
  TrendingUp, 
  TrendingDown,
  Gift,
  History,
  Target,
  Zap,
  Calendar,
  Filter,
  RefreshCw
} from 'lucide-react'
import Layout from '@/components/layout/Layout'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { tokenAPI } from '@/lib/api'
import { toast } from 'react-hot-toast'

interface TokenWallet {
  balance: number
  lifetimeEarned: number
  lifetimeSpent: number
  recentTransactions: Array<{
    id: string
    type: string
    amount: number
    source: string
    description: string
    createdAt: string
    metadata?: any
  }>
}

interface TokenReward {
  id: string
  name: string
  description: string
  tokenCost: number
  rewardType: string
  rewardValue?: number
  canAfford: boolean
  available: boolean
}

export default function TokensPage() {
  const [wallet, setWallet] = useState<TokenWallet | null>(null)
  const [rewards, setRewards] = useState<TokenReward[]>([])
  const [opportunities, setOpportunities] = useState<any[]>([])
  const [transactions, setTransactions] = useState<any[]>([])
  const [analytics, setAnalytics] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [period, setPeriod] = useState<'week' | 'month' | 'year'>('month')
  const [transactionFilter, setTransactionFilter] = useState<'all' | 'earn' | 'spend'>('all')

  useEffect(() => {
    fetchTokenData()
  }, [period])

  const fetchTokenData = async () => {
    try {
      setLoading(true)
      const [walletRes, rewardsRes, opportunitiesRes, analyticsRes] = await Promise.all([
        tokenAPI.getWallet(),
        tokenAPI.getRewards(),
        tokenAPI.getOpportunities(),
        tokenAPI.getAnalytics(period)
      ])

      if (walletRes.success) setWallet(walletRes.data)
      if (rewardsRes.success) setRewards(rewardsRes.data)
      if (opportunitiesRes.success) setOpportunities(opportunitiesRes.data)
      if (analyticsRes.success) setAnalytics(analyticsRes.data)
    } catch (error) {
      console.error('Error fetching token data:', error)
      toast.error('Failed to load token data')
    } finally {
      setLoading(false)
    }
  }

  const fetchTransactions = async () => {
    try {
      const response = await tokenAPI.getTransactions(1, 20, transactionFilter === 'all' ? undefined : transactionFilter)
      if (response.success) {
        setTransactions(response.data.transactions)
      }
    } catch (error) {
      console.error('Error fetching transactions:', error)
    }
  }

  useEffect(() => {
    fetchTransactions()
  }, [transactionFilter])

  const redeemReward = async (rewardId: string) => {
    try {
      const response = await tokenAPI.redeemReward(rewardId)
      if (response.success) {
        toast.success(response.message)
        fetchTokenData() // Refresh data
      }
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to redeem reward')
    }
  }

  const getTransactionIcon = (type: string, source: string) => {
    if (type === 'earn') {
      if (source.includes('referral')) return <TrendingUp className="h-4 w-4 text-green-500" />
      if (source.includes('bonus')) return <Gift className="h-4 w-4 text-blue-500" />
      return <Zap className="h-4 w-4 text-yellow-500" />
    }
    return <TrendingDown className="h-4 w-4 text-red-500" />
  }

  const getTokenBalanceColor = (balance: number) => {
    if (balance >= 10000) return 'text-purple-600'
    if (balance >= 5000) return 'text-blue-600'
    if (balance >= 1000) return 'text-green-600'
    if (balance >= 100) return 'text-yellow-600'
    return 'text-gray-600'
  }

  const getRewardTypeIcon = (type: string) => {
    switch (type) {
      case 'subscription_waiver': return <Calendar className="h-5 w-5 text-blue-500" />
      case 'service_discount': return <TrendingDown className="h-5 w-5 text-green-500" />
      case 'feature_unlock': return <Zap className="h-5 w-5 text-purple-500" />
      default: return <Gift className="h-5 w-5 text-gray-500" />
    }
  }

  if (loading) {
    return (
      <Layout>
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <h1 className="text-3xl font-bold text-gray-900">Token Wallet</h1>
            <div className="animate-pulse bg-gray-200 h-10 w-24 rounded"></div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[1, 2, 3].map((i) => (
              <div key={i} className="animate-pulse bg-gray-200 h-32 rounded-lg"></div>
            ))}
          </div>
        </div>
      </Layout>
    )
  }

  return (
    <Layout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Token Wallet</h1>
            <p className="text-gray-600">Manage your tokens, view rewards, and track earnings</p>
          </div>
          <Button onClick={fetchTokenData} disabled={loading}>
            <RefreshCw className={`h-4 w-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
        </div>

        {/* Wallet Overview */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <Card className="bg-gradient-to-br from-yellow-50 to-yellow-100 border-yellow-200">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium flex items-center">
                <Coins className="h-4 w-4 mr-2 text-yellow-600" />
                Current Balance
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className={`text-3xl font-bold ${getTokenBalanceColor(wallet?.balance || 0)}`}>
                {(wallet?.balance || 0).toLocaleString()}
              </div>
              <p className="text-sm text-gray-600">
                ~${((wallet?.balance || 0) / 100).toFixed(2)} USD value
              </p>
            </CardContent>
          </Card>

          <Card className="bg-gradient-to-br from-green-50 to-green-100 border-green-200">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium flex items-center">
                <TrendingUp className="h-4 w-4 mr-2 text-green-600" />
                Lifetime Earned
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-green-600">
                {(wallet?.lifetimeEarned || 0).toLocaleString()}
              </div>
              <p className="text-sm text-gray-600">
                Total tokens earned
              </p>
            </CardContent>
          </Card>

          <Card className="bg-gradient-to-br from-blue-50 to-blue-100 border-blue-200">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium flex items-center">
                <Gift className="h-4 w-4 mr-2 text-blue-600" />
                Lifetime Spent
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-blue-600">
                {(wallet?.lifetimeSpent || 0).toLocaleString()}
              </div>
              <p className="text-sm text-gray-600">
                Total tokens redeemed
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Earning Opportunities */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center">
              <Target className="h-5 w-5 mr-2" />
              Earning Opportunities
            </CardTitle>
          </CardHeader>
          <CardContent>
            {opportunities.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {opportunities.map((opportunity, index) => (
                  <div key={index} className="p-4 border rounded-lg hover:shadow-md transition-shadow">
                    <div className="flex items-center justify-between mb-2">
                      <h3 className="font-semibold text-gray-900">{opportunity.title}</h3>
                      <Badge className="bg-yellow-100 text-yellow-800">
                        +{opportunity.tokenReward} tokens
                      </Badge>
                    </div>
                    <p className="text-sm text-gray-600 mb-3">{opportunity.description}</p>
                    <div className="flex items-center justify-between">
                      <span className={`text-xs px-2 py-1 rounded-full ${
                        opportunity.difficulty === 'Easy' ? 'bg-green-100 text-green-800' :
                        opportunity.difficulty === 'Medium' ? 'bg-yellow-100 text-yellow-800' :
                        'bg-red-100 text-red-800'
                      }`}>
                        {opportunity.difficulty}
                      </span>
                      {opportunity.progress !== undefined && (
                        <span className="text-sm text-gray-500">
                          {opportunity.progress}/{opportunity.target}
                        </span>
                      )}
                    </div>
                    {opportunity.progress !== undefined && (
                      <div className="mt-2 w-full bg-gray-200 rounded-full h-2">
                        <div 
                          className="bg-blue-600 h-2 rounded-full transition-all"
                          style={{ width: `${(opportunity.progress / opportunity.target) * 100}%` }}
                        />
                      </div>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-8">
                <Target className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                <p className="text-gray-600">No earning opportunities available right now.</p>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Available Rewards */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center justify-between">
              <span className="flex items-center">
                <Gift className="h-5 w-5 mr-2" />
                Available Rewards ({rewards.length})
              </span>
              <Button variant="outline" onClick={() => window.location.href = '/mlm/rewards'}>
                View All Rewards
              </Button>
            </CardTitle>
          </CardHeader>
          <CardContent>
            {rewards.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {rewards.slice(0, 6).map((reward) => (
                  <div key={reward.id} className={`p-4 border rounded-lg ${
                    reward.canAfford ? 'border-green-200 bg-green-50' : 'border-gray-200'
                  }`}>
                    <div className="flex items-center justify-between mb-2">
                      {getRewardTypeIcon(reward.rewardType)}
                      <Badge className={reward.canAfford ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'}>
                        {reward.tokenCost} tokens
                      </Badge>
                    </div>
                    <h3 className="font-semibold text-gray-900 mb-2">{reward.name}</h3>
                    <p className="text-sm text-gray-600 mb-3">{reward.description}</p>
                    <Button 
                      size="sm" 
                      className="w-full"
                      disabled={!reward.canAfford || !reward.available}
                      onClick={() => redeemReward(reward.id)}
                    >
                      {!reward.available ? 'Not Available' :
                       !reward.canAfford ? 'Insufficient Tokens' : 'Redeem'}
                    </Button>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-8">
                <Gift className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                <p className="text-gray-600">No rewards available at the moment.</p>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Transaction History */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center justify-between">
              <span className="flex items-center">
                <History className="h-5 w-5 mr-2" />
                Transaction History
              </span>
              <select
                value={transactionFilter}
                onChange={(e) => setTransactionFilter(e.target.value as any)}
                className="px-3 py-2 border border-gray-300 rounded-md text-sm"
              >
                <option value="all">All Transactions</option>
                <option value="earn">Earnings Only</option>
                <option value="spend">Spending Only</option>
              </select>
            </CardTitle>
          </CardHeader>
          <CardContent>
            {wallet?.recentTransactions && wallet.recentTransactions.length > 0 ? (
              <div className="space-y-3">
                {wallet.recentTransactions.map((transaction) => (
                  <div key={transaction.id} className="flex items-center justify-between p-3 border rounded-lg">
                    <div className="flex items-center space-x-3">
                      {getTransactionIcon(transaction.type, transaction.source)}
                      <div>
                        <p className="font-medium text-gray-900">{transaction.description}</p>
                        <p className="text-sm text-gray-500">
                          {new Date(transaction.createdAt).toLocaleDateString()} • {transaction.source}
                        </p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className={`font-semibold ${
                        transaction.type === 'earn' ? 'text-green-600' : 'text-red-600'
                      }`}>
                        {transaction.type === 'earn' ? '+' : '-'}{Math.abs(transaction.amount)} tokens
                      </p>
                      <Badge variant="outline" className="text-xs">
                        {transaction.type}
                      </Badge>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-8">
                <History className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                <p className="text-gray-600">No transactions yet. Start earning tokens!</p>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Analytics */}
        {analytics && (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <TrendingUp className="h-5 w-5 mr-2" />
                Token Analytics ({period})
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
                <div className="text-center">
                  <p className="text-2xl font-bold text-green-600">
                    +{analytics.periodStats?.totalEarned || 0}
                  </p>
                  <p className="text-sm text-gray-600">Tokens Earned</p>
                </div>
                <div className="text-center">
                  <p className="text-2xl font-bold text-red-600">
                    -{analytics.periodStats?.totalSpent || 0}
                  </p>
                  <p className="text-sm text-gray-600">Tokens Spent</p>
                </div>
                <div className="text-center">
                  <p className="text-2xl font-bold text-blue-600">
                    {(analytics.periodStats?.totalEarned || 0) - (analytics.periodStats?.totalSpent || 0)}
                  </p>
                  <p className="text-sm text-gray-600">Net Change</p>
                </div>
              </div>

              {/* Earning Sources */}
              {analytics.earningSources && analytics.earningSources.length > 0 && (
                <div>
                  <h4 className="font-semibold text-gray-900 mb-3">Earning Sources</h4>
                  <div className="space-y-2">
                    {analytics.earningSources.map((source: any, index: number) => (
                      <div key={index} className="flex items-center justify-between p-2 bg-gray-50 rounded">
                        <span className="text-sm text-gray-600">{source.source}</span>
                        <span className="font-medium text-green-600">+{source.totalTokens} tokens</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        )}
      </div>
    </Layout>
  )
}
