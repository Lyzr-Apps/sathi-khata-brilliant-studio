'use client'

import { useState, useEffect } from 'react'
import { callAIAgent } from '@/lib/aiAgent'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Slider } from '@/components/ui/slider'
import {
  FaHome,
  FaPlusCircle,
  FaChartLine,
  FaQuestionCircle,
  FaUtensils,
  FaJar,
  FaBoxOpen,
  FaCandy,
  FaCookie,
  FaCarrot,
  FaCar,
  FaBox,
  FaGasPump,
  FaEllipsisH,
  FaMinus,
  FaPlus,
  FaCheck,
  FaUndo,
  FaComments,
  FaMicrophone,
  FaVolumeUp,
  FaArrowUp,
  FaArrowDown,
  FaSmile,
  FaMeh,
  FaFrown,
  FaTimes,
  FaPaperPlane
} from 'react-icons/fa'
import { Loader2 } from 'lucide-react'

// TypeScript interfaces from test responses
interface BusinessCompanionResponse {
  status: 'success' | 'error'
  result: {
    unified_guidance: string
    key_highlights: string[]
    action_suggestions: string[]
    emotional_support: string
  }
  metadata?: {
    agent_name: string
    timestamp: string
    agents_consulted: string[]
  }
}

interface SalesInsightsResponse {
  status: 'success' | 'error'
  result: {
    insights: string
    top_selling_items: string[]
    trends: string
    encouragement: string
  }
  metadata?: {
    agent_name: string
    timestamp: string
  }
}

interface ExpenseTrackerResponse {
  status: 'success' | 'error'
  result: {
    spending_summary: string
    cost_alerts: string[]
    spending_categories: string[]
    supportive_note: string
  }
  metadata?: {
    agent_name: string
    timestamp: string
  }
}

// Local data types
interface Item {
  id: string
  name: string
  icon: any
  price: number
  quantity?: number
}

interface SaleRecord {
  id: string
  itemId: string
  itemName: string
  quantity: number
  amount: number
  timestamp: Date
}

interface Expense {
  id: string
  category: string
  amount: number
  note?: string
  timestamp: Date
}

interface ChatMessage {
  id: string
  role: 'user' | 'assistant'
  content: string
  timestamp: Date
  highlights?: string[]
  suggestions?: string[]
}

// Agent ID
const BUSINESS_COMPANION_MANAGER_ID = '6985991ba791e6e318b8df96'

// Pre-defined items
const PRESET_ITEMS: Item[] = [
  { id: '1', name: 'Samosas', icon: FaUtensils, price: 15 },
  { id: '2', name: 'Pickle Jars', icon: FaJar, price: 150 },
  { id: '3', name: 'Tiffin/Lunchboxes', icon: FaBoxOpen, price: 80 },
  { id: '4', name: 'Ladoos', icon: FaCandy, price: 20 },
  { id: '5', name: 'Homemade Snacks', icon: FaCookie, price: 25 },
]

// Expense categories
const EXPENSE_CATEGORIES = [
  { id: 'vegetables', name: 'Vegetables', icon: FaCarrot, color: 'bg-green-100 text-green-600' },
  { id: 'travel', name: 'Travel', icon: FaCar, color: 'bg-blue-100 text-blue-600' },
  { id: 'materials', name: 'Materials', icon: FaBox, color: 'bg-purple-100 text-purple-600' },
  { id: 'gas', name: 'Gas', icon: FaGasPump, color: 'bg-red-100 text-red-600' },
  { id: 'other', name: 'Other', icon: FaEllipsisH, color: 'bg-gray-100 text-gray-600' },
]

export default function Home() {
  // Screen state
  const [currentScreen, setCurrentScreen] = useState<'home' | 'expense' | 'progress' | 'guidance'>('home')

  // Data state
  const [items, setItems] = useState<Item[]>(PRESET_ITEMS)
  const [sales, setSales] = useState<SaleRecord[]>([])
  const [expenses, setExpenses] = useState<Expense[]>([])
  const [selectedItem, setSelectedItem] = useState<Item | null>(null)
  const [quantity, setQuantity] = useState(1)
  const [lastAction, setLastAction] = useState<{ type: string; data: any } | null>(null)

  // Expense form state
  const [selectedCategory, setSelectedCategory] = useState<string>('')
  const [expenseAmount, setExpenseAmount] = useState([250])
  const [expenseNote, setExpenseNote] = useState('')

  // Chat state
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([])
  const [chatInput, setChatInput] = useState('')
  const [isLoading, setIsLoading] = useState(false)

  // User name
  const [userName] = useState('Didi')

  // Load data from localStorage
  useEffect(() => {
    const savedSales = localStorage.getItem('ghar-ka-hisaab-sales')
    const savedExpenses = localStorage.getItem('ghar-ka-hisaab-expenses')

    if (savedSales) {
      const parsed = JSON.parse(savedSales)
      setSales(parsed.map((s: any) => ({ ...s, timestamp: new Date(s.timestamp) })))
    }
    if (savedExpenses) {
      const parsed = JSON.parse(savedExpenses)
      setExpenses(parsed.map((e: any) => ({ ...e, timestamp: new Date(e.timestamp) })))
    }
  }, [])

  // Save data to localStorage
  useEffect(() => {
    if (sales.length > 0) {
      localStorage.setItem('ghar-ka-hisaab-sales', JSON.stringify(sales))
    }
  }, [sales])

  useEffect(() => {
    if (expenses.length > 0) {
      localStorage.setItem('ghar-ka-hisaab-expenses', JSON.stringify(expenses))
    }
  }, [expenses])

  // Time-appropriate greeting
  const getGreeting = () => {
    const hour = new Date().getHours()
    if (hour < 12) return 'Good Morning'
    if (hour < 17) return 'Good Afternoon'
    return 'Good Evening'
  }

  // Calculate stats
  const getTodayStats = () => {
    const today = new Date().toDateString()
    const todaySales = sales.filter(s => s.timestamp.toDateString() === today)
    const todayExpenses = expenses.filter(e => e.timestamp.toDateString() === today)

    const totalSales = todaySales.reduce((sum, s) => sum + s.amount, 0)
    const totalExpenses = todayExpenses.reduce((sum, e) => sum + e.amount, 0)
    const profit = totalSales - totalExpenses

    return { totalSales, totalExpenses, profit, itemsSold: todaySales.reduce((sum, s) => sum + s.quantity, 0) }
  }

  const getWeekStats = () => {
    const weekAgo = new Date()
    weekAgo.setDate(weekAgo.getDate() - 7)

    const weekSales = sales.filter(s => s.timestamp >= weekAgo)
    const weekExpenses = expenses.filter(e => e.timestamp >= weekAgo)

    const totalSales = weekSales.reduce((sum, s) => sum + s.amount, 0)
    const totalExpenses = weekExpenses.reduce((sum, e) => sum + e.amount, 0)
    const profit = totalSales - totalExpenses

    return { totalSales, totalExpenses, profit }
  }

  // Record sale
  const recordSale = () => {
    if (!selectedItem || quantity <= 0) return

    const sale: SaleRecord = {
      id: Date.now().toString(),
      itemId: selectedItem.id,
      itemName: selectedItem.name,
      quantity,
      amount: selectedItem.price * quantity,
      timestamp: new Date(),
    }

    setSales(prev => [sale, ...prev])
    setLastAction({ type: 'sale', data: sale })
    setSelectedItem(null)
    setQuantity(1)
  }

  // Add expense
  const addExpense = () => {
    if (!selectedCategory) return

    const expense: Expense = {
      id: Date.now().toString(),
      category: selectedCategory,
      amount: expenseAmount[0],
      note: expenseNote,
      timestamp: new Date(),
    }

    setExpenses(prev => [expense, ...prev])
    setLastAction({ type: 'expense', data: expense })
    setSelectedCategory('')
    setExpenseAmount([250])
    setExpenseNote('')
    setCurrentScreen('home')
  }

  // Undo last action
  const undoLastAction = () => {
    if (!lastAction) return

    if (lastAction.type === 'sale') {
      setSales(prev => prev.filter(s => s.id !== lastAction.data.id))
    } else if (lastAction.type === 'expense') {
      setExpenses(prev => prev.filter(e => e.id !== lastAction.data.id))
    }

    setLastAction(null)
  }

  // Send chat message
  const sendChatMessage = async () => {
    if (!chatInput.trim()) return

    const userMessage: ChatMessage = {
      id: Date.now().toString(),
      role: 'user',
      content: chatInput,
      timestamp: new Date(),
    }

    setChatMessages(prev => [...prev, userMessage])
    setChatInput('')
    setIsLoading(true)

    try {
      // Build context from recent data
      const weekStats = getWeekStats()
      const todayStats = getTodayStats()
      const recentSales = sales.slice(0, 10)
      const recentExpenses = expenses.slice(0, 10)

      const context = `
Recent Activity:
- This week: ${weekStats.totalSales} rupees in sales, ${weekStats.totalExpenses} in expenses
- Today: ${todayStats.itemsSold} items sold, ${todayStats.totalSales} rupees earned
- Recent sales: ${recentSales.map(s => `${s.quantity} ${s.itemName}`).join(', ')}
- Recent expenses: ${recentExpenses.map(e => `${e.amount} on ${e.category}`).join(', ')}

User question: ${chatInput}
`

      const result = await callAIAgent(context, BUSINESS_COMPANION_MANAGER_ID)

      if (result.success && result.response.status === 'success') {
        // Parse response - handle markdown wrapper
        let parsedResult = result.response.result

        // If result contains raw_text with markdown, parse it
        if (typeof parsedResult === 'object' && 'raw_text' in parsedResult) {
          const rawText = parsedResult.raw_text as string
          // Extract JSON from markdown code block
          const jsonMatch = rawText.match(/```json\s*([\s\S]*?)\s*```/)
          if (jsonMatch) {
            const jsonStr = jsonMatch[1]
            const parsed = JSON.parse(jsonStr)
            parsedResult = parsed.result
          }
        }

        const assistantMessage: ChatMessage = {
          id: (Date.now() + 1).toString(),
          role: 'assistant',
          content: parsedResult.unified_guidance || parsedResult.emotional_support || 'I\'m here to help!',
          timestamp: new Date(),
          highlights: parsedResult.key_highlights || [],
          suggestions: parsedResult.action_suggestions || [],
        }

        setChatMessages(prev => [...prev, assistantMessage])
      } else {
        const errorMessage: ChatMessage = {
          id: (Date.now() + 1).toString(),
          role: 'assistant',
          content: 'I apologize, I\'m having trouble right now. Please try again in a moment.',
          timestamp: new Date(),
        }
        setChatMessages(prev => [...prev, errorMessage])
      }
    } catch (error) {
      console.error('Chat error:', error)
      const errorMessage: ChatMessage = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: 'I apologize, I\'m having trouble right now. Please try again in a moment.',
        timestamp: new Date(),
      }
      setChatMessages(prev => [...prev, errorMessage])
    } finally {
      setIsLoading(false)
    }
  }

  const stats = getTodayStats()

  // Render screens
  const renderHomeScreen = () => (
    <div className="flex-1 overflow-y-auto pb-24 px-4 pt-6">
      {/* Greeting Header */}
      <div className="mb-6">
        <h1 className="text-3xl font-bold text-orange-800 mb-1">
          {getGreeting()}, {userName}!
        </h1>
        <p className="text-orange-600 text-lg">
          Let's track your business today
        </p>
      </div>

      {/* Quick Stats Bar */}
      <div className="grid grid-cols-3 gap-3 mb-6">
        <Card className="bg-orange-50 border-orange-200">
          <CardContent className="p-4 text-center">
            <div className="text-2xl font-bold text-orange-700">₹{stats.totalSales}</div>
            <div className="text-xs text-orange-600">Sales Today</div>
          </CardContent>
        </Card>
        <Card className="bg-cream-50 border-orange-200">
          <CardContent className="p-4 text-center">
            <div className="text-2xl font-bold text-orange-700">{stats.itemsSold}</div>
            <div className="text-xs text-orange-600">Items Sold</div>
          </CardContent>
        </Card>
        <Card className={`${stats.profit >= 0 ? 'bg-green-50 border-green-200' : 'bg-red-50 border-red-200'}`}>
          <CardContent className="p-4 text-center">
            <div className={`text-2xl font-bold ${stats.profit >= 0 ? 'text-green-700' : 'text-red-700'}`}>
              ₹{stats.profit}
            </div>
            <div className={`text-xs ${stats.profit >= 0 ? 'text-green-600' : 'text-red-600'}`}>Profit</div>
          </CardContent>
        </Card>
      </div>

      {/* Item Cards Grid */}
      <div>
        <h2 className="text-xl font-semibold text-orange-800 mb-4">Quick Record Sales</h2>
        <div className="grid grid-cols-2 gap-4 mb-6">
          {items.map(item => (
            <Card
              key={item.id}
              className={`cursor-pointer transition-all hover:shadow-lg ${
                selectedItem?.id === item.id ? 'ring-4 ring-orange-400 bg-orange-50' : 'bg-white'
              }`}
              onClick={() => {
                setSelectedItem(item)
                setQuantity(1)
              }}
            >
              <CardContent className="p-6 text-center">
                <item.icon className="w-16 h-16 mx-auto mb-3 text-orange-500" />
                <div className="font-semibold text-lg text-gray-800">{item.name}</div>
                <div className="text-sm text-gray-600">₹{item.price} each</div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>

      {/* Quantity Selector (when item selected) */}
      {selectedItem && (
        <Card className="fixed bottom-24 left-4 right-4 shadow-2xl bg-orange-500 text-white z-50">
          <CardContent className="p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-xl font-bold">{selectedItem.name}</h3>
              <button
                onClick={() => setSelectedItem(null)}
                className="p-2"
              >
                <FaTimes className="w-5 h-5" />
              </button>
            </div>
            <div className="flex items-center justify-between mb-4">
              <Button
                size="lg"
                onClick={() => setQuantity(Math.max(1, quantity - 1))}
                className="w-16 h-16 rounded-full bg-orange-600 hover:bg-orange-700 text-white text-2xl"
              >
                <FaMinus />
              </Button>
              <div className="text-4xl font-bold">{quantity}</div>
              <Button
                size="lg"
                onClick={() => setQuantity(quantity + 1)}
                className="w-16 h-16 rounded-full bg-orange-600 hover:bg-orange-700 text-white text-2xl"
              >
                <FaPlus />
              </Button>
            </div>
            <div className="text-center mb-4">
              <div className="text-sm opacity-90">Total Amount</div>
              <div className="text-3xl font-bold">₹{selectedItem.price * quantity}</div>
            </div>
            <Button
              size="lg"
              onClick={recordSale}
              className="w-full h-14 bg-white text-orange-600 hover:bg-orange-100 text-xl font-bold"
            >
              <FaCheck className="mr-2" /> Record Sale
            </Button>
          </CardContent>
        </Card>
      )}

      {/* Floating Guidance Button */}
      <Button
        size="lg"
        onClick={() => setCurrentScreen('guidance')}
        className="fixed bottom-28 right-4 w-16 h-16 rounded-full bg-orange-500 hover:bg-orange-600 shadow-xl z-40"
      >
        <FaComments className="w-6 h-6" />
      </Button>

      {/* Undo Button */}
      {lastAction && (
        <Button
          size="lg"
          onClick={undoLastAction}
          className="fixed bottom-28 left-4 bg-gray-500 hover:bg-gray-600 shadow-xl"
        >
          <FaUndo className="mr-2" /> Undo
        </Button>
      )}
    </div>
  )

  const renderExpenseScreen = () => (
    <div className="flex-1 overflow-y-auto pb-24 px-4 pt-6">
      <div className="mb-6">
        <h1 className="text-3xl font-bold text-orange-800 mb-1">Add Expense</h1>
        <p className="text-orange-600">Track your spending</p>
      </div>

      {/* Category Selection */}
      <div className="mb-8">
        <h2 className="text-xl font-semibold text-gray-800 mb-4">Select Category</h2>
        <div className="grid grid-cols-2 gap-4">
          {EXPENSE_CATEGORIES.map(cat => (
            <Card
              key={cat.id}
              className={`cursor-pointer transition-all ${
                selectedCategory === cat.id
                  ? 'ring-4 ring-orange-400 bg-orange-50'
                  : 'bg-white hover:shadow-lg'
              }`}
              onClick={() => setSelectedCategory(cat.id)}
            >
              <CardContent className="p-6 text-center">
                <div className={`w-16 h-16 mx-auto mb-3 rounded-full flex items-center justify-center ${cat.color}`}>
                  <cat.icon className="w-8 h-8" />
                </div>
                <div className="font-semibold text-lg text-gray-800">{cat.name}</div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>

      {/* Amount Slider */}
      {selectedCategory && (
        <>
          <div className="mb-8">
            <h2 className="text-xl font-semibold text-gray-800 mb-4">Amount</h2>
            <div className="bg-white p-6 rounded-lg shadow">
              <div className="text-center mb-4">
                <div className="text-4xl font-bold text-orange-600">₹{expenseAmount[0]}</div>
              </div>
              <Slider
                value={expenseAmount}
                onValueChange={setExpenseAmount}
                min={10}
                max={5000}
                step={10}
                className="mb-4"
              />
              <div className="flex justify-between text-sm text-gray-600">
                <span>थोड़ा / Little</span>
                <span>बहुत / Lot</span>
              </div>
            </div>
          </div>

          {/* Optional Note */}
          <div className="mb-8">
            <h2 className="text-xl font-semibold text-gray-800 mb-4">Note (Optional)</h2>
            <Input
              placeholder="Add a note about this expense..."
              value={expenseNote}
              onChange={(e) => setExpenseNote(e.target.value)}
              className="h-14 text-lg"
            />
          </div>

          {/* Save Button */}
          <Button
            size="lg"
            onClick={addExpense}
            className="w-full h-16 bg-orange-500 hover:bg-orange-600 text-xl font-bold"
          >
            <FaCheck className="mr-2 w-6 h-6" /> Save Expense
          </Button>
        </>
      )}
    </div>
  )

  const renderProgressScreen = () => {
    const weekStats = getWeekStats()
    const lastWeekStart = new Date()
    lastWeekStart.setDate(lastWeekStart.getDate() - 14)
    const lastWeekEnd = new Date()
    lastWeekEnd.setDate(lastWeekEnd.getDate() - 7)

    const lastWeekSales = sales.filter(
      s => s.timestamp >= lastWeekStart && s.timestamp < lastWeekEnd
    )
    const lastWeekExpenses = expenses.filter(
      e => e.timestamp >= lastWeekStart && e.timestamp < lastWeekEnd
    )

    const lastWeekTotal = lastWeekSales.reduce((sum, s) => sum + s.amount, 0)
    const lastWeekExpensesTotal = lastWeekExpenses.reduce((sum, e) => sum + e.amount, 0)
    const lastWeekProfit = lastWeekTotal - lastWeekExpensesTotal

    const salesChange = weekStats.totalSales - lastWeekTotal
    const profitChange = weekStats.profit - lastWeekProfit

    const moodIcon = weekStats.profit >= 500 ? FaSmile : weekStats.profit >= 0 ? FaMeh : FaFrown
    const moodColor = weekStats.profit >= 500 ? 'text-green-500' : weekStats.profit >= 0 ? 'text-yellow-500' : 'text-orange-500'
    const MoodIcon = moodIcon

    return (
      <div className="flex-1 overflow-y-auto pb-24 px-4 pt-6">
        <div className="mb-6">
          <h1 className="text-3xl font-bold text-orange-800 mb-1">My Progress</h1>
          <p className="text-orange-600">See how you're doing</p>
        </div>

        {/* Weekly Mood Indicator */}
        <Card className="mb-6 bg-gradient-to-br from-orange-50 to-orange-100 border-orange-200">
          <CardContent className="p-8 text-center">
            <MoodIcon className={`w-20 h-20 mx-auto mb-4 ${moodColor}`} />
            <h2 className="text-2xl font-bold text-orange-800 mb-2">This Week's Overall Mood</h2>
            <p className="text-orange-700 text-lg">
              {weekStats.profit >= 500
                ? 'Excellent! You\'re doing great!'
                : weekStats.profit >= 0
                ? 'Good progress! Keep it up!'
                : 'Stay positive! Every day is a new opportunity!'}
            </p>
          </CardContent>
        </Card>

        {/* Comparison Cards */}
        <h2 className="text-xl font-semibold text-gray-800 mb-4">This Week vs Last Week</h2>

        <Card className="mb-4">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-sm text-gray-600">Sales</div>
                <div className="text-3xl font-bold text-orange-700">₹{weekStats.totalSales}</div>
              </div>
              <div className="text-right">
                {salesChange >= 0 ? (
                  <div className="flex items-center text-green-600">
                    <FaArrowUp className="mr-1" />
                    <span className="text-xl font-bold">₹{salesChange}</span>
                  </div>
                ) : (
                  <div className="flex items-center text-red-600">
                    <FaArrowDown className="mr-1" />
                    <span className="text-xl font-bold">₹{Math.abs(salesChange)}</span>
                  </div>
                )}
                <div className="text-sm text-gray-600">vs last week</div>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="mb-4">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-sm text-gray-600">Profit</div>
                <div className={`text-3xl font-bold ${weekStats.profit >= 0 ? 'text-green-700' : 'text-red-700'}`}>
                  ₹{weekStats.profit}
                </div>
              </div>
              <div className="text-right">
                {profitChange >= 0 ? (
                  <div className="flex items-center text-green-600">
                    <FaArrowUp className="mr-1" />
                    <span className="text-xl font-bold">₹{profitChange}</span>
                  </div>
                ) : (
                  <div className="flex items-center text-red-600">
                    <FaArrowDown className="mr-1" />
                    <span className="text-xl font-bold">₹{Math.abs(profitChange)}</span>
                  </div>
                )}
                <div className="text-sm text-gray-600">vs last week</div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Encouragement Message */}
        <Card className="bg-orange-500 text-white">
          <CardContent className="p-6 text-center">
            <FaSmile className="w-12 h-12 mx-auto mb-3" />
            <p className="text-lg font-semibold">
              {salesChange >= 0
                ? 'Amazing work! Your sales are growing!'
                : 'Every small step counts! Keep going, you\'re doing great!'}
            </p>
          </CardContent>
        </Card>
      </div>
    )
  }

  const renderGuidanceScreen = () => (
    <div className="flex-1 flex flex-col pb-24">
      <div className="px-4 pt-6 pb-4 bg-orange-500 text-white">
        <h1 className="text-2xl font-bold">Get Guidance</h1>
        <p>Ask me anything about your business</p>
      </div>

      {/* Chat Messages */}
      <div className="flex-1 overflow-y-auto px-4 py-4 bg-orange-50">
        {chatMessages.length === 0 && (
          <div className="text-center py-12">
            <FaComments className="w-16 h-16 mx-auto mb-4 text-orange-300" />
            <p className="text-orange-600 text-lg mb-6">Start a conversation!</p>

            {/* Suggestion Chips */}
            <div className="space-y-3">
              <Button
                onClick={() => setChatInput('Am I earning well this week?')}
                className="w-full bg-white text-orange-600 hover:bg-orange-100 h-auto py-4 text-left justify-start"
              >
                <FaQuestionCircle className="mr-2 flex-shrink-0" />
                <span>Am I earning well this week?</span>
              </Button>
              <Button
                onClick={() => setChatInput('What sold most this week?')}
                className="w-full bg-white text-orange-600 hover:bg-orange-100 h-auto py-4 text-left justify-start"
              >
                <FaChartLine className="mr-2 flex-shrink-0" />
                <span>What sold most this week?</span>
              </Button>
              <Button
                onClick={() => setChatInput('Should I change my prices?')}
                className="w-full bg-white text-orange-600 hover:bg-orange-100 h-auto py-4 text-left justify-start"
              >
                <FaUtensils className="mr-2 flex-shrink-0" />
                <span>Should I change my prices?</span>
              </Button>
            </div>
          </div>
        )}

        {chatMessages.map(msg => (
          <div
            key={msg.id}
            className={`mb-4 ${msg.role === 'user' ? 'text-right' : 'text-left'}`}
          >
            <div
              className={`inline-block max-w-[85%] p-4 rounded-2xl ${
                msg.role === 'user'
                  ? 'bg-orange-500 text-white'
                  : 'bg-white text-gray-800 shadow'
              }`}
            >
              <p className="text-lg mb-2">{msg.content}</p>

              {msg.highlights && msg.highlights.length > 0 && (
                <div className="mt-3 pt-3 border-t border-orange-200">
                  <div className="text-sm font-semibold mb-2 text-orange-700">Key Points:</div>
                  <ul className="space-y-1">
                    {msg.highlights.map((h, i) => (
                      <li key={i} className="text-sm flex items-start">
                        <FaCheck className="mr-2 mt-1 flex-shrink-0 text-green-600" />
                        <span>{h}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {msg.suggestions && msg.suggestions.length > 0 && (
                <div className="mt-3 pt-3 border-t border-orange-200">
                  <div className="text-sm font-semibold mb-2 text-orange-700">Suggestions:</div>
                  <ul className="space-y-1">
                    {msg.suggestions.map((s, i) => (
                      <li key={i} className="text-sm flex items-start">
                        <FaArrowUp className="mr-2 mt-1 flex-shrink-0 text-blue-600" />
                        <span>{s}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </div>
        ))}

        {isLoading && (
          <div className="text-left mb-4">
            <div className="inline-block bg-white p-4 rounded-2xl shadow">
              <Loader2 className="w-6 h-6 animate-spin text-orange-500" />
            </div>
          </div>
        )}
      </div>

      {/* Chat Input */}
      <div className="px-4 py-4 bg-white border-t">
        <div className="flex gap-2">
          <Input
            placeholder="Type your question..."
            value={chatInput}
            onChange={(e) => setChatInput(e.target.value)}
            onKeyPress={(e) => e.key === 'Enter' && !isLoading && sendChatMessage()}
            className="flex-1 h-14 text-lg"
            disabled={isLoading}
          />
          <Button
            size="lg"
            onClick={sendChatMessage}
            disabled={!chatInput.trim() || isLoading}
            className="w-14 h-14 bg-orange-500 hover:bg-orange-600"
          >
            {isLoading ? (
              <Loader2 className="w-6 h-6 animate-spin" />
            ) : (
              <FaPaperPlane className="w-5 h-5" />
            )}
          </Button>
        </div>
      </div>
    </div>
  )

  return (
    <div className="min-h-screen bg-gradient-to-br from-orange-50 to-cream-50 flex flex-col">
      {/* Main Content */}
      {currentScreen === 'home' && renderHomeScreen()}
      {currentScreen === 'expense' && renderExpenseScreen()}
      {currentScreen === 'progress' && renderProgressScreen()}
      {currentScreen === 'guidance' && renderGuidanceScreen()}

      {/* Bottom Navigation */}
      <nav className="fixed bottom-0 left-0 right-0 bg-white border-t border-orange-200 shadow-lg z-50">
        <div className="flex justify-around">
          <button
            onClick={() => setCurrentScreen('home')}
            className={`flex-1 py-4 flex flex-col items-center justify-center min-h-[64px] ${
              currentScreen === 'home' ? 'text-orange-600' : 'text-gray-500'
            }`}
          >
            <FaHome className="w-6 h-6 mb-1" />
            <span className="text-xs font-medium">Home</span>
          </button>
          <button
            onClick={() => setCurrentScreen('expense')}
            className={`flex-1 py-4 flex flex-col items-center justify-center min-h-[64px] ${
              currentScreen === 'expense' ? 'text-orange-600' : 'text-gray-500'
            }`}
          >
            <FaPlusCircle className="w-6 h-6 mb-1" />
            <span className="text-xs font-medium">Add Expense</span>
          </button>
          <button
            onClick={() => setCurrentScreen('progress')}
            className={`flex-1 py-4 flex flex-col items-center justify-center min-h-[64px] ${
              currentScreen === 'progress' ? 'text-orange-600' : 'text-gray-500'
            }`}
          >
            <FaChartLine className="w-6 h-6 mb-1" />
            <span className="text-xs font-medium">My Progress</span>
          </button>
          <button
            onClick={() => setCurrentScreen('guidance')}
            className={`flex-1 py-4 flex flex-col items-center justify-center min-h-[64px] ${
              currentScreen === 'guidance' ? 'text-orange-600' : 'text-gray-500'
            }`}
          >
            <FaQuestionCircle className="w-6 h-6 mb-1" />
            <span className="text-xs font-medium">Help</span>
          </button>
        </div>
      </nav>
    </div>
  )
}
